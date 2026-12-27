'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Logo from '@/components/layout/Logo';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { ROLE_LABELS } from '@/lib/types-bousla';
import {
  ShieldCheck,
  Loader2,
  ArrowLeft,
  Compass,
  GraduationCap,
  Briefcase,
  CheckCircle2,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { user, profile, authReady, signInWithGoogle } = useFirebase();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (authReady && user && profile) {
      // Allow user to stay or navigate clearly; don't force jarring redirect while testing
    }
  }, [authReady, user, profile]);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const p = await signInWithGoogle();
      showToast(
        p ? `مرحباً ${p.displayName} — صلاحيتك: ${ROLE_LABELS[p.role]}` : 'تم تسجيل الدخول بنجاح',
        'success'
      );
      router.push('/dashboard');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'تعذّر تسجيل الدخول عبر Google';
      if (msg.includes('popup-closed-by-user')) {
        showToast('تم إغلاق نافذة تسجيل الدخول قبل الإتمام', 'info');
      } else {
        showToast('حدث خطأ أثناء تسجيل الدخول. تأكد من السماح بالنوافذ المنبثقة.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] flex flex-col lg:flex-row">
      {/* Right: Auth Card */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white">
        <div className="flex items-center justify-between">
          <Logo variant="light" size="medium" href="/" />
          <Link
            href="/"
            className="text-xs font-semibold text-[#0066B3] hover:text-[#0B254E] inline-flex items-center gap-1"
          >
            <span>البوابة العامة</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="max-w-md w-full mx-auto py-10">
          <h1 className="font-cairo font-extrabold text-2xl sm:text-3xl text-[#0B254E] mb-2">
            الدخول إلى بوصلة
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-8">
            سجّل دخولك عبر حساب Google لحفظ أعمالك ومسودات القوالب والسيرة الذاتية وإدارة الدوائر والصلاحيات فعلياً في قاعدة البيانات.
          </p>

          {user && profile ? (
            <div className="p-5 rounded-xl bg-[#F5F8FC] border border-slate-200 space-y-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-[#0B254E]">{profile.displayName}</p>
                  <p className="text-xs text-slate-500">
                    {profile.email} · {ROLE_LABELS[profile.role]}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/dashboard"
                  className="py-2.5 px-3 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold text-center transition-colors"
                >
                  لوحة العمل
                </Link>
                <Link
                  href="/admin"
                  className="py-2.5 px-3 rounded-lg bg-white border border-slate-200 hover:border-[#0066B3] text-[#0B254E] text-xs font-bold text-center transition-colors"
                >
                  الإدارة والصلاحيات
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                onClick={handleGoogleSignIn}
                disabled={loading || !authReady}
                className="w-full py-3.5 px-4 rounded-xl bg-[#0B254E] hover:bg-[#0066B3] text-white font-cairo font-bold text-sm flex items-center justify-center gap-3 transition-colors disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#FFB82B]" />
                    <span>جاري التحقق من الحساب...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#FFFFFF"
                        d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                      />
                    </svg>
                    <span>المتابعة بحساب Google</span>
                  </>
                )}
              </button>

              <p className="text-xs text-slate-500 leading-relaxed text-center">
                الحسابات الجديدة تحصل تلقائياً على صلاحية «عضو / طالب»، ويمكن لمدير النظام ترقيتها من لوحة الإدارة إلى دكتور مشرف أو منسقة جودة أو رئيسة دائرة.
              </p>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-xs font-bold text-[#0B254E] mb-3">تصفح البوابة دون تسجيل دخول</p>
            <div className="grid grid-cols-3 gap-2">
              <Link
                href="/professional"
                className="flex flex-col items-center gap-1.5 p-3 rounded-lg border border-slate-200 hover:border-[#0066B3] text-xs font-semibold text-slate-700 transition-colors"
              >
                <Compass className="w-4 h-4 text-[#0066B3]" />
                <span>المهني</span>
              </Link>
              <Link
                href="/academic"
                className="flex flex-col items-center gap-1.5 p-3 rounded-lg border border-slate-200 hover:border-[#0066B3] text-xs font-semibold text-slate-700 transition-colors"
              >
                <GraduationCap className="w-4 h-4 text-[#0066B3]" />
                <span>الأكاديمي</span>
              </Link>
              <Link
                href="/careers"
                className="flex flex-col items-center gap-1.5 p-3 rounded-lg border border-slate-200 hover:border-[#0066B3] text-xs font-semibold text-slate-700 transition-colors"
              >
                <Briefcase className="w-4 h-4 text-[#0066B3]" />
                <span>سوق العمل</span>
              </Link>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-slate-400">
          بوصلة · منصة العلاقات العامة الذكية · جامعة العلوم والتكنولوجيا — قسم الإعلام
        </p>
      </div>

      {/* Left: Royal Navy Brand Panel */}
      <div className="hidden lg:flex w-1/2 bg-[#0B254E] text-white p-14 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #33B5F2 0%, transparent 45%), radial-gradient(circle at 80% 80%, #0066B3 0%, transparent 48%)',
          }}
        />
        <div className="relative z-10 space-y-4">
          <p className="text-xs font-bold text-[#FFB82B]">منصة بوصلة الذكية للعلاقات العامة</p>
          <h2 className="font-cairo font-extrabold text-3xl leading-snug max-w-md">
            بوابة معرفية موحّدة، وغرفة عمليات رقمية بصلاحيات حقيقية
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed max-w-md">
            تجمع منصة بوصلة بين المجالات الثلاثة (المهني، الأكاديمي، سوق العمل) وأحد عشر وحدة تشغيلية مدعومة بـ Gemini مع حفظ فعلي في قاعدة البيانات.
          </p>
        </div>

        <div className="relative z-10 border-t border-white/15 pt-6 space-y-2.5 max-w-md">
          <div className="flex items-center gap-2.5 text-white">
            <ShieldCheck className="w-5 h-5 text-[#FFB82B]" />
            <span className="font-cairo font-bold text-sm">القاعدة الذهبية في بوصلة</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            الذكاء الاصطناعي يجهّز المسودة الأولى والتحليل الأولي (~80% من العمل الروتيني)، ويبقى التدقيق والمراجعة والاعتماد البشري شرطاً إلزامياً قبل أي نشر أو إرسال رسمي.
          </p>
        </div>
      </div>
    </div>
  );
}
