'use client';

import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import type { UserProfile } from './types-bousla';

export async function logAuditAction(
  profile: UserProfile | null,
  action: string,
  targetType: string,
  targetTitle: string
) {
  if (!profile) return;
  try {
    await addDoc(collection(db, 'auditLogs'), {
      actorId: profile.uid,
      actorName: (profile.displayName || profile.email).slice(0, 120),
      actorRole: profile.role,
      action: action.slice(0, 160),
      targetType: targetType.slice(0, 80),
      targetTitle: targetTitle.slice(0, 200),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'auditLogs');
  }
}
