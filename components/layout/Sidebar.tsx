'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Logo from './Logo';
import {
  LayoutDashboard,
  FileText,
  Newspaper,
  Share2,
  Radio,
  Users,
  ShieldAlert,
  Calendar,
  Headphones,
  BarChart3,
  ShieldCheck,
  Globe,
  GraduationCap,
  Briefcase,
  Compass,
  LogOut,
  X,
  LogIn,
} from 'lucide-react';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { ROLE_LABELS } from '@/lib/types-bousla';

export const navItems = [
  { name: 'لوحة القيادة', href: '/dashboard', icon: LayoutDashboard },
  { name: 'استوديو المحتوى', href: '/content', icon: FileText },
  { name: 'البيانات الصحفية', href: '/press', icon: Newspaper },
  { name: 'التواصل الاجتماعي', href: '/social', icon: Share2 },
  { name: 'رادار الإعلام', href: '/radar', icon: Radio },
  { name: 'دليل الصحفيين', href: '/journalists', icon: Users },
  { name: 'مركز الأزمات', href: '/crisis', icon: ShieldAlert },
  { name: 'إدارة الفعاليات', href: '/events', icon: Calendar },
  { name: 'خدمة المتعاملين', href: '/tickets', icon: Headphones },
  { name: 'التحليلات والتقارير', href: '/analytics', icon: BarChart3 },
  { name: 'الإدارة والصلاحيات', href: '/admin', icon: ShieldCheck },
];

const portalLinks = [
  { name: 'البوابة الرئيسية', href: '/', icon: Globe },
  { name: 'المجال المهني', href: '/professional', icon: Compass },
  { name: 'المجال الأكاديمي', href: '/academic', icon: GraduationCap },
  { name: 'سوق العمل', href: '/careers', icon: Briefcase },
];

export default function Sidebar({ onCloseMobile }: { onCloseMobile?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, signOutUser } = useFirebase();
  const { showToast } = useToast();

  const handleLogout = async () => {
    try {
      await signOutUser();
      showToast('تم تسجيل الخروج من منصة بوصلة', 'info');
      router.push('/login');
    } catch {
      showToast('تعذّر تسجيل الخروج حالياً', 'error');
    }
  };

  return (
    <aside className="w-full h-full bg-[#0B254E] text-slate-200 flex flex-col border-l border-[#081C3B] select-none">
      {/* Header / Logo */}
      <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#081C3B]/45">
        <Logo variant="dark" size="medium" href="/" />
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden text-slate-300 hover:text-white p-1.5 rounded-md hover:bg-white/10"
            aria-label="إغلاق القائمة"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Primary Workspace Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5 custom-scrollbar">
        <p className="px-3 pb-2 text-[11px] font-semibold text-[#33B5F2]/80 tracking-wide">
          وحدات لوحة العمل
        </p>
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-[#0066B3]/40 text-white font-bold'
                  : 'text-slate-300 hover:bg-white/7 hover:text-white'
              }`}
            >
              {isActive && (
                <span className="absolute right-0 top-2 bottom-2 w-1 bg-[#FFB82B] rounded-l-full" />
              )}
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#FFB82B]' : 'text-slate-400'
                }`}
              />
              <span className="truncate">{item.name}</span>
            </Link>
          );
        })}

        <div className="pt-4 mt-4 border-t border-white/10">
          <p className="px-3 pb-2 text-[11px] font-semibold text-slate-400">
            البوابة العامة والمجالات
          </p>
          {portalLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className="flex items-center gap-3 px-3.5 py-2 rounded-lg text-[12.5px] font-medium text-slate-300 hover:bg-white/7 hover:text-white transition-colors"
              >
                <Icon className="w-3.5 h-3.5 shrink-0 text-[#33B5F2]/80" />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
          <Link
            href="/roadmap"
            onClick={onCloseMobile}
            className="flex items-center gap-3 px-3.5 py-2 rounded-lg text-[12.5px] font-medium text-slate-300 hover:bg-white/7 hover:text-white transition-colors"
          >
            <Compass className="w-3.5 h-3.5 shrink-0 text-[#FFB82B]/80" />
            <span className="truncate">خارطة الطريق</span>
          </Link>
        </div>
      </nav>

      {/* Footer / User & Logout */}
      <div className="p-3 border-t border-white/10 bg-[#081C3B]/45 shrink-0">
        {user ? (
          <div className="space-y-2">
            <div className="px-2.5 py-1.5 text-right">
              <p className="text-xs font-bold text-white truncate">
                {profile?.displayName || user.displayName || 'مستخدم بوصلة'}
              </p>
              <p className="text-[11px] text-[#33B5F2] truncate">
                {profile ? ROLE_LABELS[profile.role] : 'جاري تحميل الصلاحية'}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-200 hover:bg-rose-500/15 hover:text-white transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            onClick={onCloseMobile}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-bold bg-[#FFB82B] hover:bg-[#FFC74D] text-[#0B254E] transition-colors"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>تسجيل الدخول</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
