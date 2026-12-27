'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import PortalHeader from '@/components/layout/PortalHeader';
import PortalFooter from '@/components/layout/PortalFooter';
import { DEFAULT_DEPARTMENTS } from '@/lib/data/departments-and-reputation';
import { CASE_STUDY_VERIFY } from '@/lib/data/content-and-templates';
import type { DepartmentRecord } from '@/lib/types-bousla';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  ArrowLeft,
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
} from 'lucide-react';

const DOMAIN_CARDS = [
  {
    href: '/professional',
    title: '01. المجال المهني',
    subtitle: 'مكتبة الأزمات (10 مواضيع)، 5 سيناريوهات عربية، 10 قوالب ذكية، تقارير الرصد، ودراسة حالة «تحقّق قبل أن تشارك».',
    meta: 'إدارة السمعة · الإعلام والجمهور · المحتوى والحملات',
    image: '/assets/images/bousla_domain_professional_1798342628702.jpg',
    cta: 'استكشف المجال المهني',
  },
  {
    href: '/academic',
    title: '02. المجال الأكاديمي',
    subtitle: 'دليل المقررات الدراسية واختباراتها الذاتية، قاموس 50 مصطلحاً عربي–إنجليزي، ودليل مشروع التخرج الكامل.',
    meta: 'المقررات · القاموس · التلخيص والاختبارات بـ Gemini',
    image: '/assets/images/bousla_domain_academic_1798342629587.jpg',
    cta: 'استكشف المجال الأكاديمي',
  },
  {
    href: '/careers',
    title: '03. مجال سوق العمل',
    subtitle: 'خريطة 20 مهارة مطلوبة، 15 بطاقة وظيفة، منشئ وفاحص السيرة الذاتية، 10 أسئلة مقابلات، و3 مسارات تعلم.',
    meta: 'المهارات · الوظائف · مدرب المقابلات بـ Gemini',
    image: '/assets/images/bousla_domain_careers_1798342629662.jpg',
    cta: 'استكشف سوق العمل',
  },
];

const WORKSPACE_MODULES = [
  { name: 'لوحة القيادة', desc: 'ملخص الأداء والاعتمادات والتنبيهات', href: '/dashboard', icon: LayoutDashboard },
  { name: 'استوديو المحتوى والقوالب', desc: 'صياغة بـ Gemini ومكتبة القوالب العشرة', href: '/content', icon: FileText },
  { name: 'البيانات الصحفية', desc: 'دورة حياة كاملة من المسودة للتوزيع', href: '/press', icon: Newspaper },
  { name: 'التواصل الاجتماعي', desc: 'جدولة المنشورات وتحليل التفاعل', href: '/social', icon: Share2 },
  { name: 'رادار الإعلام والمشاعر', desc: 'تحليل نبرة الجمهور العربي بـ Gemini', href: '/radar', icon: Radio },
  { name: 'دليل الصحفيين', desc: 'قاعدة علاقات إعلامية مصنفة', href: '/journalists', icon: Users },
  { name: 'مركز الأزمات', desc: 'مستشار الأزمات وسيناريوهات الاستجابة', href: '/crisis', icon: ShieldAlert },
  { name: 'إدارة الفعاليات', desc: 'تخطيط ما قبل وأثناء وبعد الفعالية', href: '/events', icon: Calendar },
  { name: 'خدمة المتعاملين', desc: 'طلبات الصحفيين وردود Gemini المقترحة', href: '/tickets', icon: Headphones },
  { name: 'التحليلات وROI', desc: 'قياس الأثر والتقارير التنفيذية', href: '/analytics', icon: BarChart3 },
  { name: 'الإدارة والصلاحيات', desc: 'إدارة الأدوار والمراجعات وسجل العمليات', href: '/admin', icon: ShieldCheck },
];

const AI_CAPABILITIES = [
  {
    index: '01',
    title: 'الكاتب الذكي — القوالب العشرة واستوديو المحتوى',
    desc: 'يصوغ البيانات الصحفية وخطط الحملات والمحتوى التوعوي انطلاقاً من مدخلاتك الفعلية، مع التنبيه لأي معلومة ناقصة دون اختلاق أسماء أو أرقام.',
  },
  {
    index: '02',
    title: 'قارئ المشاعر — رادار الإعلام',
    desc: 'يقرأ النصوص العربية واللهجات ويصنفها إلى إيجابي أو محايد أو سلبي مع تقدير مستوى الخطورة وتوصية مهنية فورية.',
  },
  {
    index: '03',
    title: 'مستشار الأزمات — غرفة العمليات',
    desc: 'يلخّص الموقف ويقترح بياناً أولياً متزناً وأسئلة الصحفيين المتوقعة وخطة استجابة مرحلية مستندة لمكتبة الأزمات.',
  },
  {
    index: '04',
    title: 'المساعد العام والأكاديمي والمهني',
    desc: 'مساعد عائم في كل الشاشات، يولّد أسئلة مراجعة للمقررات ويفحص السيرة الذاتية ويدرب الخريجات على المقابلات.',
  },
];

export default function HomePage() {
  const [departments, setDepartments] = useState<DepartmentRecord[]>(DEFAULT_DEPARTMENTS);

  useEffect(() => {
    const q = query(
      collection(db, 'departments'),
      where('domain', 'in', ['professional', 'academic', 'careers']),
      limit(10)
    );
    getDocs(q)
      .then((snap) => {
        if (!snap.empty) {
          const loaded = snap.docs
            .map((d) => ({ ...(d.data() as DepartmentRecord), id: d.id }))
            .sort((a, b) => (a.code || a.id).localeCompare(b.code || b.id));
          setDepartments(loaded);
        }
      })
      .catch(() => {
        // Keep bundled defaults gracefully on public portal if unseeded or offline
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FC] text-[#0F172A]">
      <PortalHeader />

      <main className="flex-1">
        {/* Hero Split */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold text-[#0066B3]">
                منظومة العلاقات العامة الذكية · جامعة العلوم والتكنولوجيا · إشراف د. يوسف سلمان
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold font-cairo text-[#0B254E] leading-[1.2] max-w-2xl">
                بوصلة توجّه كل خطوة في العلاقات العامة من الدراسة إلى غرفة العمليات
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                منصة عربية واحدة تجمع البوابة المعرفية بثلاثة مجالات (مهني، أكاديمي، وسوق عمل) مع لوحة عمل تشغيلية من 11 وحدة مدعومة بـ Gemini، بحيث ينجز الذكاء الاصطناعي المسودة الأولى ويبقى القرار والمراجعة النهائية للإنسان دائماً.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0B254E] text-white text-sm font-semibold hover:bg-[#0066B3] transition-colors whitespace-nowrap"
                >
                  <span>دخول لوحة العمل</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <Link
                  href="/professional"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 bg-white text-[#0B254E] text-sm font-semibold hover:border-[#0066B3] hover:text-[#0066B3] transition-colors whitespace-nowrap"
                >
                  <span>تصفّح البوابة العامة</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden bg-gradient-to-br from-[#0B254E] via-[#0066B3] to-[#33B5F2]">
                <img
                  src="/assets/images/bousla_hero_editorial_1798342629281.jpg"
                  alt="غرفة عمليات التواصل الاستراتيجي في منصة بوصلة"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B254E]/75 via-[#0B254E]/15 to-transparent flex items-end p-6">
                  <div className="text-white">
                    <p className="text-xs font-medium text-[#FFB82B]">القاعدة الذهبية في بوصلة</p>
                    <p className="text-sm sm:text-base font-semibold mt-1 max-w-md leading-snug">
                      الذكاء الاصطناعي ينجز المسودة والتحليل الأولي، ولا يُنشر أو يُعتمد أي محتوى دون مراجعة بشرية موثقة.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width summary strip */}
          <div className="border-t border-slate-200 bg-[#F5F8FC]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0B254E]">3</p>
                <p className="text-xs text-slate-600 mt-1">مجالات معرفية مترابطة</p>
              </div>
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0B254E]">5</p>
                <p className="text-xs text-slate-600 mt-1">دوائر محتوى بإشراف أكاديمي</p>
              </div>
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0B254E]">10 + 1</p>
                <p className="text-xs text-slate-600 mt-1">وحدات تشغيلية ومساعد Gemini</p>
              </div>
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0B254E]">100%</p>
                <p className="text-xs text-slate-600 mt-1">حفظ دائم وصلاحيات عبر Firebase</p>
              </div>
            </div>
          </div>
        </section>

        {/* Three Domains Bento */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-[#0066B3] mb-2">أولاً · البوابة العامة المفتوحة للجميع</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-cairo text-[#0B254E]">
                ثلاثة مجالات تتكامل في مسار واحد
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md">
              تدرس الطالبة أكاديمياً، وتكتسب مهارات سوق العمل، ثم توظف المعرفة والأدوات داخل المجال المهني ولوحة العمل.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {DOMAIN_CARDS.map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-[#0066B3] transition-colors"
              >
                <div className="aspect-[4/3] bg-gradient-to-br from-[#0B254E] to-[#33B5F2] overflow-hidden">
                  <img
                    src={card.image}
                    alt={card.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-slate-500 mb-2">{card.meta}</p>
                    <h3 className="text-xl font-bold font-cairo text-[#0B254E] group-hover:text-[#0066B3] transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed mt-2">{card.subtitle}</p>
                  </div>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0066B3]">
                    <span>{card.cta}</span>
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Five Departments (Synced with Firestore) */}
        <section className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold text-[#0066B3] mb-2">فريق المشروع وهيكل الدوائر</p>
                <h2 className="text-2xl sm:text-3xl font-extrabold font-cairo text-[#0B254E]">
                  الدوائر الخمس ومسؤولات المحتوى
                </h2>
              </div>
              <Link
                href="/admin"
                className="text-sm font-semibold text-[#0066B3] hover:underline whitespace-nowrap"
              >
                تعديل الأسماء والصلاحيات من الإدارة ←
              </Link>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl overflow-hidden bg-white">
              {departments.map((dept, idx) => (
                <div
                  key={dept.id}
                  className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F5F8FC] transition-colors"
                >
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-[#0066B3] tabular-nums">
                        {dept.code || `0${idx + 1}`}
                      </span>
                      <h3 className="text-base sm:text-lg font-bold font-cairo text-[#0B254E]">
                        {dept.name}
                      </h3>
                    </div>
                    <p className="text-sm text-slate-600">{dept.subtitle}</p>
                    <p className="text-xs text-slate-500">{dept.deliverablesSummary}</p>
                  </div>
                  <div className="text-right md:text-left shrink-0 space-y-1">
                    <p className="text-sm font-bold text-[#0B254E]">{dept.leadName}</p>
                    <p className="text-xs text-slate-500">إشراف: {dept.supervisorName}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Case Study Proof Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="bg-[#0B254E] text-white rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-semibold text-[#FFB82B]">نموذج تطبيقي افتراضي من الفكرة إلى القياس</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-cairo leading-snug">
                {CASE_STUDY_VERIFY.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {CASE_STUDY_VERIFY.executiveSummary}
              </p>
              <p className="text-xs text-slate-400">{CASE_STUDY_VERIFY.disclaimer}</p>
              <div className="pt-2">
                <Link
                  href="/professional?tab=case-study"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FFB82B] text-[#0B254E] text-sm font-bold hover:bg-[#ffc64d] transition-colors"
                >
                  <span>عرض الدراسة والميزانية والاستبيان</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              {CASE_STUDY_VERIFY.kpis.map((kpi) => (
                <div key={kpi.metric} className="bg-white/5 border border-white/10 rounded-xl p-5">
                  <p className="text-xs text-slate-300">{kpi.metric}</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-[#33B5F2] mt-2">
                    {kpi.actual}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">المستهدف: {kpi.target}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Gemini AI Capabilities */}
        <section className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold text-[#0066B3] mb-2">الذكاء الاصطناعي المدمج عبر Gemini</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-cairo text-[#0B254E]">
                أربع قدرات ذكية تعمل فعلياً داخل المنصة
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {AI_CAPABILITIES.map((cap) => (
                <div key={cap.index} className="p-6 border border-slate-200 rounded-xl bg-[#F5F8FC]">
                  <p className="font-mono text-xs font-semibold text-[#0066B3] tabular-nums mb-2">
                    {cap.index}
                  </p>
                  <h3 className="text-lg font-bold font-cairo text-[#0B254E] mb-2">{cap.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{cap.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Direct Access to All Workspace Modules */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-[#0066B3] mb-2">ثانياً · لوحة العمل التشغيلية</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-cairo text-[#0B254E]">
                وصول مباشر لجميع صفحات لوحة التحكم
              </h2>
            </div>
            <Link href="/roadmap" className="text-sm font-semibold text-[#0066B3] hover:underline whitespace-nowrap">
              عرض خارطة الطريق لما بعد التخرج ←
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {WORKSPACE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="p-5 bg-white border border-slate-200 rounded-xl hover:border-[#0066B3] transition-colors flex items-start gap-3.5 group"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#0B254E]/5 text-[#0B254E] group-hover:bg-[#0B254E] group-hover:text-[#FFB82B] transition-colors flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold font-cairo text-[#0B254E] truncate">{mod.name}</h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{mod.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <PortalFooter />
    </div>
  );
}
