import React from 'react';
import Link from 'next/link';
import PortalHeader from '@/components/layout/PortalHeader';
import PortalFooter from '@/components/layout/PortalFooter';
import { POST_GRAD_ROADMAP } from '@/lib/data/careers';
import { ArrowLeft } from 'lucide-react';

export default function RoadmapPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FC]">
      <PortalHeader />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-8">
          <p className="text-xs font-semibold text-[#0066B3] mb-2">رؤية التطوير والنمو المستقبلي</p>
          <h1 className="text-3xl font-extrabold font-cairo text-[#0B254E]">
            خارطة الطريق لما بعد التخرج
          </h1>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed max-w-3xl">
            تُظهر هذه الصفحة العناصر الثمانية المؤجلة عمداً إلى ما بعد مرحلة التخرج وتوفر التمويل، لضمان إطلاق نسخة متكاملة عالية الجودة الآن مع وضوح مسار التوسع المستقبلي أمام اللجنة والشركاء.
          </p>
        </div>

        <div className="space-y-6">
          {POST_GRAD_ROADMAP.map((phase, idx) => (
            <div key={phase.phase} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-bold text-[#0066B3] tabular-nums">
                    0{idx + 1}
                  </span>
                  <h2 className="text-xl font-bold font-cairo text-[#0B254E]">{phase.phase}</h2>
                </div>
                <span className="text-xs font-semibold text-slate-500 font-mono">{phase.timeframe}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {phase.items.map((item) => (
                  <div key={item.title} className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-100">
                    <h3 className="text-sm font-bold font-cairo text-[#0B254E]">{item.title}</h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-[#0B254E] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold font-cairo">جاهز لتجربة ما يعمل الآن؟</h3>
            <p className="text-xs text-slate-300 mt-1">تصفّح جميع الوحدات العشر والمساعد الذكي Gemini في لوحة العمل.</p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FFB82B] text-[#0B254E] text-sm font-bold whitespace-nowrap"
          >
            <span>فتح لوحة العمل</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>
      </main>

      <PortalFooter />
    </div>
  );
}
