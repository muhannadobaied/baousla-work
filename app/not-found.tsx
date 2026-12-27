'use client';

import Link from 'next/link';
import { ArrowRight, Compass } from 'lucide-react';
import Logo from '@/components/layout/Logo';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0B254E] text-white flex flex-col items-center justify-center p-6 text-center">
      <div className="mb-8">
        <Logo variant="dark" size="large" href="/" />
      </div>
      <div className="max-w-md w-full bg-[#081C3B]/80 border border-white/10 rounded-2xl p-8">
        <div className="w-14 h-14 bg-[#0066B3]/30 text-[#33B5F2] rounded-xl flex items-center justify-center mx-auto mb-5">
          <Compass className="w-7 h-7" />
        </div>
        <h1 className="text-4xl font-extrabold font-cairo mb-2 tabular-nums">404</h1>
        <h2 className="text-lg font-bold font-cairo text-white mb-3">الصفحة غير موجودة</h2>
        <p className="text-sm text-slate-300 mb-7 leading-relaxed">
          عذراً، المسار الذي تحاول الوصول إليه غير متاح أو ربما تم نقله داخل منصة بوصلة.
        </p>
        <div className="flex flex-col gap-2.5">
          <Link
            href="/dashboard"
            className="w-full py-3 rounded-lg text-sm font-bold bg-[#FFB82B] hover:bg-[#FFC74D] text-[#0B254E] transition-colors flex items-center justify-center gap-2"
          >
            <span>الانتقال إلى لوحة العمل</span>
            <ArrowRight className="w-4 h-4 rotate-180" />
          </Link>
          <Link
            href="/"
            className="w-full py-3 rounded-lg text-sm font-semibold bg-white/10 hover:bg-white/15 text-white transition-colors"
          >
            العودة إلى البوابة العامة
          </Link>
        </div>
      </div>
    </div>
  );
}
