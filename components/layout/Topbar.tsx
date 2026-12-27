'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, ArrowUpLeft, LogIn, Loader2 } from 'lucide-react';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { ROLE_LABELS } from '@/lib/types-bousla';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'لوحة القيادة التنفيذية',
  '/content': 'استوديو المحتوى والقوالب الذكي',
  '/press': 'إدارة البيانات الصحفية',
  '/social': 'إدارة منصات التواصل الاجتماعي',
  '/radar': 'رادار الإعلام وتحليل المشاعر',
  '/journalists': 'دليل الصحفيين والمؤثرين',
  '/crisis': 'مركز إدارة الأزمات',
  '/events': 'إدارة الفعاليات والمؤتمرات',
  '/tickets': 'خدمة المتعاملين والاستفسارات',
  '/analytics': 'التحليلات والتقارير التنفيذية',
  '/admin': 'الإدارة والصلاحيات والمراجعات',
};

export default function Topbar({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const pathname = usePathname();
  const { user, profile, authReady, signInWithGoogle } = useFirebase();
  const { showToast } = useToast();
  const [signingIn, setSigningIn] = useState(false);

  const pageTitle =
    PAGE_TITLES[pathname] ||
    Object.entries(PAGE_TITLES).find(([k]) => k !== '/dashboard' && pathname.startsWith(k))?.[1] ||
    'لوحة عمل بوصلة';

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
      showToast('تم تسجيل الدخول بنجاح', 'success');
    } catch {
      showToast('تعذّر إتمام تسجيل الدخول عبر Google', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const initial = (profile?.displayName || user?.displayName || 'ب').charAt(0);

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-8 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-30 print:hidden">
      {/* Zone 1: Menu toggle + current page context */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden text-[#0B254E] hover:bg-slate-100 p-2 rounded-lg transition-colors shrink-0"
          aria-label="فتح القائمة الجانبية"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-cairo font-extrabold text-[15px] md:text-base text-[#0B254E] truncate">
            {pageTitle}
          </h1>
          <p className="hidden sm:block text-[11px] text-slate-500 truncate">
            بوصلة · كل مخرجات الذكاء الاصطناعي تُراجع وتُعتمد بشرياً قبل النشر
          </p>
        </div>
      </div>

      {/* Zone 2 & 3: Portal switch + user session */}
      <div className="flex items-center gap-3 shrink-0">
        <Link
          href="/"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#0066B3] hover:text-[#0B254E] whitespace-nowrap px-2.5 py-1.5 rounded-lg hover:bg-slate-50 transition-colors"
        >
          <span>البوابة العامة</span>
          <ArrowUpLeft className="w-3.5 h-3.5" />
        </Link>

        {!authReady ? (
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
            <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
          </div>
        ) : user ? (
          <div className="flex items-center gap-2.5 pr-3 border-r border-slate-200">
            {profile?.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#0B254E] text-white flex items-center justify-center font-cairo font-bold text-xs shrink-0">
                {initial}
              </div>
            )}
            <div className="hidden md:flex flex-col text-right leading-tight">
              <span className="text-xs font-bold text-[#0B254E] max-w-[140px] truncate">
                {profile?.displayName || user.displayName}
              </span>
              <span className="text-[11px] text-slate-500">
                {profile ? ROLE_LABELS[profile.role] : 'عضو'}
              </span>
            </div>
          </div>
        ) : (
          <button
            onClick={handleSignIn}
            disabled={signingIn}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold whitespace-nowrap transition-colors disabled:opacity-60"
          >
            {signingIn ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LogIn className="w-3.5 h-3.5" />
            )}
            <span>دخول Google</span>
          </button>
        )}
      </div>
    </header>
  );
}
