'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider, BOOTSTRAPPED_ADMIN_EMAIL } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import type { UserProfile, UserRole } from '@/lib/types-bousla';

interface FirebaseContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  isApprover: boolean;
  isTeamMember: boolean;
  signInWithGoogle: () => Promise<UserProfile | null>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

const inFlightProfiles = new Map<string, Promise<UserProfile>>();

async function ensureUserProfile(firebaseUser: User): Promise<UserProfile> {
  const existingPromise = inFlightProfiles.get(firebaseUser.uid);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    const userRef = doc(db, 'users', firebaseUser.uid);

    let snap;
    try {
      snap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
    }

    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const emailNormalized = (firebaseUser.email || '').trim().toLowerCase();
    const isBootstrap =
      firebaseUser.emailVerified === true &&
      emailNormalized === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

    const role: UserRole = isBootstrap ? 'super_admin' : 'member';
    const displayName = (
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'مستخدم بوصلة'
    ).slice(0, 120);

    const newProfile: UserProfile = {
      uid: firebaseUser.uid,
      displayName,
      email: (firebaseUser.email || '').slice(0, 200),
      photoURL: (firebaseUser.photoURL || '').slice(0, 500),
      role,
      department: isBootstrap ? 'all' : 'content',
      title: isBootstrap ? 'مدير المنصة والمشرف التقني' : 'عضو مسجل في بوصلة',
      active: true,
    };

    try {
      await setDoc(userRef, {
        ...newProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return newProfile;
    } catch (error) {
      // If another tab/listener created the doc concurrently, read and return it instead of failing.
      try {
        const retrySnap = await getDoc(userRef);
        if (retrySnap.exists()) {
          return retrySnap.data() as UserProfile;
        }
      } catch {
        // Fall through to report original CREATE error
      }
      handleFirestoreError(error, OperationType.CREATE, `users/${firebaseUser.uid}`);
    }
  })();

  inFlightProfiles.set(firebaseUser.uid, task);
  try {
    return await task;
  } finally {
    inFlightProfiles.delete(firebaseUser.uid);
  }
}

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const loadProfile = useCallback(async (u: User | null) => {
    if (!u) {
      setProfile(null);
      return null;
    }
    try {
      const p = await ensureUserProfile(u);
      setProfile(p);
      return p;
    } catch (err) {
      console.error('Failed to load profile:', err);
      return null;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      await loadProfile(u);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [loadProfile]);

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    setUser(result.user);
    return loadProfile(result.user);
  }, [loadProfile]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await loadProfile(auth.currentUser);
    }
  }, [loadProfile]);

  const isAdmin = profile?.role === 'super_admin';
  const isApprover =
    profile?.role === 'super_admin' ||
    profile?.role === 'professor' ||
    profile?.role === 'quality_lead';
  const isTeamMember =
    isApprover ||
    profile?.role === 'dept_head' ||
    profile?.role === 'institution';

  return (
    <FirebaseContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        isApprover,
        isTeamMember,
        signInWithGoogle,
        signOutUser,
        refreshProfile,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
