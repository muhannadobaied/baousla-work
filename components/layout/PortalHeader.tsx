'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from './Logo';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { Menu, X, LogOut, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { ROLE_LABELS } from '@/lib/types-bousla';

const portalLinks = [
  { name: 'المهني', href: '/professional' },
  { name: 'الأكاديمي', href: '/academic' },
  { name: 'سوق العمل', href: '/careers' },
  { name: 'خارطة الطريق', href: '/roadmap' },
  { name: 'لوحة العمل', href: '/dashboard' },
];

export default function PortalHeader() {
  const pathname = usePathname();
  const { user, profile, authReady, signInWithGoogle, signOutUser, isApprover } = useFirebase();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleLogin = async () => {
    setBusy(true);
    try {
      const p = await signInWithGoogle();
      if (p) showToast(`مرحباً بك، ${p.displayName}`, 'success');
    } catch {
      showToast('تعذّر تسجيل الدخول بـ Google. يرجى المحاولة مجدداً.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await signOutUser();
    showToast('تم تسجيل الخروج بنجاح', 'info');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark only */}
        <Logo variant="light" size="medium" href="/" />

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600" aria-label="التنقل الرئيسي">
          {portalLinks.map((item) => {
            const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'text-[#0B254E] border-[#FFB82B]'
                    : 'border-transparent hover:text-[#0066B3]'
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {!authReady ? (
            <div className="w-28 h-9 rounded-lg bg-slate-100 animate-pulse hidden sm:block" />
          ) : user && profile ? (
            <div className="relative hidden sm:block">
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="px-4 py-2 rounded-lg bg-[#0B254E] text-white text-xs font-semibold hover:bg-[#0066B3] transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[180px] truncate"
              >
                {profile.displayName}
              </button>
              {menuOpen && (
                <div className="absolute left-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg p-2 z-50 text-right">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-sm font-bold text-[#0B254E] truncate">{profile.displayName}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{ROLE_LABELS[profile.role]}</p>
                  </div>
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#0066B3]" />
                    <span>لوحة العمل</span>
                  </Link>
                  {isApprover && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#FFB82B]" />
                      <span>الإدارة والاعتمادات</span>
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50 rounded-lg mt-1 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>تسجيل الخروج</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={handleLogin}
              disabled={busy}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#0B254E] text-white text-xs font-semibold hover:bg-[#0066B3] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {busy ? 'جاري الدخول...' : 'تسجيل الدخول'}
            </button>
          )}

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden p-2 rounded-lg text-[#0B254E] hover:bg-slate-100 cursor-pointer"
            aria-label="القائمة"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {portalLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-[#0B254E] hover:bg-slate-50"
            >
              {item.name}
            </Link>
          ))}
          <div className="pt-2 border-t border-slate-100">
            {user && profile ? (
              <div className="space-y-1">
                {isApprover && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-[#0066B3] hover:bg-slate-50"
                  >
                    الإدارة والاعتمادات
                  </Link>
                )}
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    void handleLogout();
                  }}
                  className="w-full text-right px-3 py-2.5 rounded-lg text-sm font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  تسجيل الخروج ({profile.displayName})
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  void handleLogin();
                }}
                className="w-full py-2.5 rounded-lg bg-[#0B254E] text-white text-sm font-semibold cursor-pointer"
              >
                تسجيل الدخول بحساب Google
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
