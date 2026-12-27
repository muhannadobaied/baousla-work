'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db, WORKSPACE_ID } from '@/lib/firebase';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { CASE_STUDY_VERIFY } from '@/lib/data/content-and-templates';
import WorkspaceAuthGate from '@/components/workspace/WorkspaceAuthGate';
import { Printer, Loader2 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export default function AnalyticsPage() {
  const { user, authReady, isTeamMember } = useFirebase();
  const [loading, setLoading] = useState(false);
  const [counts, setCounts] = useState({
    pressApproved: 0,
    pressTotal: 0,
    socialPublished: 0,
    socialTotal: 0,
    radarPos: 0,
    radarNeu: 0,
    radarNeg: 0,
    eventsTotal: 0,
    expectedAttendees: 0,
    ticketsResolved: 0,
    ticketsTotal: 0,
  });

  const loadAnalytics = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const ws = where('workspaceId', '==', WORKSPACE_ID);
      const [press, social, radar, events, tickets] = await Promise.all([
        getDocs(query(collection(db, 'pressReleases'), ws, limit(100))),
        getDocs(query(collection(db, 'socialPosts'), ws, limit(100))),
        getDocs(query(collection(db, 'radarMentions'), ws, limit(100))),
        getDocs(query(collection(db, 'events'), ws, limit(50))),
        getDocs(
          isTeamMember
            ? query(collection(db, 'tickets'), ws, limit(100))
            : query(collection(db, 'tickets'), where('ownerId', '==', user.uid), limit(50))
        ),
      ]);

      let radarPos = 0;
      let radarNeu = 0;
      let radarNeg = 0;
      radar.docs.forEach((d) => {
        const s = d.data().sentiment;
        if (s === 'positive') radarPos++;
        else if (s === 'negative') radarNeg++;
        else radarNeu++;
      });

      const expectedAttendees = events.docs.reduce(
        (acc, d) => acc + (Number(d.data().expectedAttendees) || 0),
        0
      );

      setCounts({
        pressApproved: press.docs.filter(
          (d) => d.data().status === 'approved' || d.data().status === 'distributed'
        ).length,
        pressTotal: press.size,
        socialPublished: social.docs.filter((d) => d.data().status === 'published').length,
        socialTotal: social.size,
        radarPos,
        radarNeu,
        radarNeg,
        eventsTotal: events.size,
        expectedAttendees,
        ticketsResolved: tickets.docs.filter((d) => d.data().status === 'resolved').length,
        ticketsTotal: tickets.size,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'analytics');
    } finally {
      setLoading(false);
    }
  }, [user, isTeamMember]);

  useEffect(() => {
    if (authReady && user) void loadAnalytics();
  }, [authReady, user, loadAnalytics]);

  if (!authReady) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#0066B3]" />
        <span>جاري التحميل...</span>
      </div>
    );
  }
  if (!user) return <WorkspaceAuthGate />;

  const kpiChart = [
    {
      name: 'الوصول الرقمي (مئات)',
      المستهدف: 200,
      الافتراضي: 225,
    },
    {
      name: 'التفاعل الإجمالي (عشرات)',
      المستهدف: 100,
      الافتراضي: 115,
    },
    {
      name: 'المشاركة في الأنشطة',
      المستهدف: 200,
      الافتراضي: 180,
    },
    {
      name: 'المعرفة (%)',
      المستهدف: 65,
      الافتراضي: 68,
    },
  ];

  const liveMetrics = [
    { label: 'البيانات المعتمدة / الإجمالي', value: `${counts.pressApproved} / ${counts.pressTotal}` },
    { label: 'المنشورات الموثقة / الإجمالي', value: `${counts.socialPublished} / ${counts.socialTotal}` },
    { label: 'مواد الرادار (إيجابي / محايد / سلبي)', value: `${counts.radarPos} / ${counts.radarNeu} / ${counts.radarNeg}` },
    { label: 'التذاكر المغلقة / الإجمالي', value: `${counts.ticketsResolved} / ${counts.ticketsTotal}` },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-cairo font-extrabold text-xl text-[#0B254E]">التحليلات والتقارير التنفيذية</h2>
          <p className="text-sm text-slate-600 mt-1">
            مؤشرات الأداء المباشرة من Firestore ومقارنة معيارية لدراسة حالة «{CASE_STUDY_VERIFY.title}» (نموذج تدريبي افتراضي).
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold shrink-0 print:hidden"
        >
          <Printer className="w-4 h-4" />
          <span>طباعة التقرير</span>
        </button>
      </div>

      {/* Live Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {liveMetrics.map((m) => (
          <div key={m.label} className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-bold text-slate-500">{m.label}</p>
            <p className="font-mono font-extrabold text-2xl text-[#0B254E] tabular-nums mt-2">
              {loading ? '—' : m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Case Study Benchmark Chart */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div>
          <h3 className="font-cairo font-bold text-base text-[#0B254E]">
            مقارنة المستهدف مقابل النتيجة الافتراضية — {CASE_STUDY_VERIFY.title}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            أرقام تدريبية مأخوذة من ملف دراسة الحالة ولا تُقدّم كإحصاءات لجهة حقيقية (مجموع الحضور المتوقع للفعاليات المسجلة: {counts.expectedAttendees})
          </p>
        </div>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={kpiChart} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="المستهدف" fill="#0B254E" radius={[6, 6, 0, 0]} />
              <Bar dataKey="الافتراضي" fill="#33B5F2" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Budget Breakdown from Case Study */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-cairo font-bold text-base text-[#0B254E]">
            الميزانية التقديرية الافتراضية للحملة ({CASE_STUDY_VERIFY.totalBudget.toLocaleString('en-US')} ريال يمني)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-[#F5F8FC] border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-6 font-bold">البند</th>
                <th className="py-3 px-6 font-bold">التكلفة التقديرية (ريال يمني)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {CASE_STUDY_VERIFY.budgetYER.map((b) => (
                <tr key={b.item}>
                  <td className="py-3 px-6 text-slate-800">{b.item}</td>
                  <td className="py-3 px-6 font-mono tabular-nums font-bold text-[#0B254E]">
                    {b.amount.toLocaleString('en-US')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
