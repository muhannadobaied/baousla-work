'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db, WORKSPACE_ID } from '@/lib/firebase';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import WorkspaceAuthGate from '@/components/workspace/WorkspaceAuthGate';
import {
  Newspaper,
  Radio,
  ShieldAlert,
  Calendar,
  FileText,
  Users,
  Share2,
  Headphones,
  BarChart3,
  ShieldCheck,
  ArrowLeft,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';

interface SummaryStats {
  pressTotal: number;
  pressPending: number;
  socialTotal: number;
  radarTotal: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  highRiskAlerts: Array<{ id: string; sourceName: string; text: string; channel: string }>;
  journalistsTotal: number;
  crisesActive: number;
  eventsTotal: number;
  ticketsOpen: number;
}

const INITIAL_STATS: SummaryStats = {
  pressTotal: 0,
  pressPending: 0,
  socialTotal: 0,
  radarTotal: 0,
  positiveCount: 0,
  neutralCount: 0,
  negativeCount: 0,
  highRiskAlerts: [],
  journalistsTotal: 0,
  crisesActive: 0,
  eventsTotal: 0,
  ticketsOpen: 0,
};

export default function DashboardPage() {
  const { user, profile, authReady, isTeamMember, isAdmin } = useFirebase();
  const [stats, setStats] = useState<SummaryStats>(INITIAL_STATS);
  const [loading, setLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const wsFilter = where('workspaceId', '==', WORKSPACE_ID);
      const [pressSnap, socialSnap, radarSnap, journSnap, crisisSnap, eventSnap, ticketSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'pressReleases'), wsFilter, limit(100))),
          getDocs(query(collection(db, 'socialPosts'), wsFilter, limit(100))),
          getDocs(query(collection(db, 'radarMentions'), wsFilter, limit(100))),
          getDocs(query(collection(db, 'journalists'), wsFilter, limit(100))),
          getDocs(query(collection(db, 'crises'), wsFilter, limit(50))),
          getDocs(query(collection(db, 'events'), wsFilter, limit(50))),
          getDocs(
            isTeamMember
              ? query(collection(db, 'tickets'), wsFilter, limit(100))
              : query(collection(db, 'tickets'), where('ownerId', '==', user.uid), limit(50))
          ),
        ]);

      let positiveCount = 0;
      let neutralCount = 0;
      let negativeCount = 0;
      const highRiskAlerts: SummaryStats['highRiskAlerts'] = [];

      radarSnap.docs.forEach((d) => {
        const data = d.data();
        if (data.sentiment === 'positive') positiveCount++;
        else if (data.sentiment === 'negative') negativeCount++;
        else neutralCount++;

        if (data.riskLevel === 'high') {
          highRiskAlerts.push({
            id: d.id,
            sourceName: String(data.sourceName || 'مصدر مرصود'),
            text: String(data.text || ''),
            channel: String(data.channel || ''),
          });
        }
      });

      setStats({
        pressTotal: pressSnap.size,
        pressPending: pressSnap.docs.filter((d) => d.data().status === 'pending_review').length,
        socialTotal: socialSnap.size,
        radarTotal: radarSnap.size,
        positiveCount,
        neutralCount,
        negativeCount,
        highRiskAlerts: highRiskAlerts.slice(0, 3),
        journalistsTotal: journSnap.size,
        crisesActive: crisisSnap.docs.filter(
          (d) => d.data().status === 'active' || d.data().status === 'monitoring'
        ).length,
        eventsTotal: eventSnap.size,
        ticketsOpen: ticketSnap.docs.filter((d) => d.data().status !== 'resolved').length,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'dashboard');
    } finally {
      setLoading(false);
    }
  }, [user, isTeamMember]);

  useEffect(() => {
    if (authReady && user) {
      void loadDashboard();
    }
  }, [authReady, user, loadDashboard]);

  if (!authReady) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#0066B3]" />
        <span>جاري تحميل لوحة القيادة...</span>
      </div>
    );
  }

  if (!user) {
    return <WorkspaceAuthGate />;
  }

  const totalEmpty =
    stats.pressTotal === 0 &&
    stats.radarTotal === 0 &&
    stats.socialTotal === 0 &&
    stats.crisesActive === 0;

  const sentimentData = [
    { name: 'إيجابي', value: stats.positiveCount, color: '#059669' },
    { name: 'محايد', value: stats.neutralCount, color: '#0066B3' },
    { name: 'سلبي', value: stats.negativeCount, color: '#dc2626' },
  ].filter((item) => item.value > 0);

  const activityData = [
    { name: 'بيانات', count: stats.pressTotal },
    { name: 'منشورات', count: stats.socialTotal },
    { name: 'رادار', count: stats.radarTotal },
    { name: 'صحفيون', count: stats.journalistsTotal },
    { name: 'فعاليات', count: stats.eventsTotal },
    { name: 'تذاكر', count: stats.ticketsOpen },
  ];

  const kpis = [
    { label: 'البيانات الصحفية', value: stats.pressTotal, note: `${stats.pressPending} بانتظار المراجعة`, href: '/press', icon: Newspaper },
    { label: 'مواد الرادار الإعلامي', value: stats.radarTotal, note: `${stats.negativeCount} سلبية`, href: '/radar', icon: Radio },
    { label: 'ملفات الأزمات النشطة', value: stats.crisesActive, note: 'متابعة واستجابة', href: '/crisis', icon: ShieldAlert },
    { label: 'الفعاليات المسجلة', value: stats.eventsTotal, note: 'قبل / أثناء / بعد', href: '/events', icon: Calendar },
  ];

  const quickModules = [
    { label: 'استوديو المحتوى', desc: 'توليد مسودات Gemini', href: '/content', icon: FileText },
    { label: 'التواصل الاجتماعي', desc: 'جدولة المنشورات', href: '/social', icon: Share2 },
    { label: 'دليل الصحفيين', desc: `${stats.journalistsTotal} جهة اتصال`, href: '/journalists', icon: Users },
    { label: 'خدمة المتعاملين', desc: `${stats.ticketsOpen} تذكرة مفتوحة`, href: '/tickets', icon: Headphones },
    { label: 'التحليلات والتقارير', desc: 'تقارير جاهزة للطباعة', href: '/analytics', icon: BarChart3 },
    { label: 'الإدارة والصلاحيات', desc: 'الاعتماد والدوائر الخمس', href: '/admin', icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-cairo font-extrabold text-2xl text-[#0B254E]">
            مرحباً، {profile?.displayName || user.displayName || 'مستخدم بوصلة'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            ملخص مباشر لعمليات العلاقات العامة المحفوظة فعلياً في قاعدة بيانات بوصلة.
          </p>
        </div>
        {isAdmin && totalEmpty && (
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FFB82B] hover:bg-[#FFC74D] text-[#0B254E] text-xs font-extrabold shrink-0"
          >
            <span>تهيئة البيانات التجريبية للعرض</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Link
              key={k.label}
              href={k.href}
              className="bg-white border border-slate-200 hover:border-[#0066B3] rounded-xl p-5 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">{k.label}</span>
                <Icon className="w-4 h-4 text-[#0066B3]" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono font-extrabold text-3xl text-[#0B254E] tabular-nums">
                  {loading ? '—' : k.value}
                </span>
                <span className="text-[11px] text-slate-500">{k.note}</span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-6">
          <h3 className="font-cairo font-bold text-base text-[#0B254E] mb-1">
            حجم العمل عبر وحدات المنصة
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            أعداد السجلات الفعلية في Firestore داخل مساحة العمل الحالية
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="count" name="عدد السجلات" fill="#0066B3" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col">
          <h3 className="font-cairo font-bold text-base text-[#0B254E] mb-1">
            توزيع المشاعر في الرادار
          </h3>
          <p className="text-xs text-slate-500 mb-4">تصنيف نبرة الجمهور باستخدام Gemini</p>
          {sentimentData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400 text-center">
              لا توجد مواد مرصودة بعد. أضف نصاً في «رادار الإعلام» لتحليل المشاعر.
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sentimentData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {sentimentData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex items-center justify-center gap-4 text-xs text-slate-600 pt-2">
            <span>إيجابي: <strong className="font-mono tabular-nums text-emerald-700">{stats.positiveCount}</strong></span>
            <span>محايد: <strong className="font-mono tabular-nums text-[#0066B3]">{stats.neutralCount}</strong></span>
            <span>سلبي: <strong className="font-mono tabular-nums text-rose-700">{stats.negativeCount}</strong></span>
          </div>
        </div>
      </div>

      {/* High Risk Alerts */}
      {stats.highRiskAlerts.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-rose-800 font-cairo font-bold text-sm">
              <AlertTriangle className="w-4 h-4" />
              <span>تنبيهات رادار عالية الخطورة ({stats.highRiskAlerts.length})</span>
            </div>
            <Link href="/radar" className="text-xs font-bold text-rose-700 hover:underline">
              فتح الرادار الإعلامي
            </Link>
          </div>
          <div className="divide-y divide-rose-200/70">
            {stats.highRiskAlerts.map((a) => (
              <div key={a.id} className="py-2.5 text-xs text-rose-900">
                <span className="font-bold">{a.sourceName} · {a.channel}: </span>
                <span>{a.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Jump Grid */}
      <div>
        <h3 className="font-cairo font-bold text-base text-[#0B254E] mb-3">وصول سريع لجميع الوحدات</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {quickModules.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.href}
                href={m.href}
                className="bg-white border border-slate-200 hover:border-[#0066B3] rounded-xl p-4 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#F5F8FC] text-[#0B254E] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-cairo font-bold text-sm text-[#0B254E] truncate">{m.label}</p>
                    <p className="text-xs text-slate-500 truncate">{m.desc}</p>
                  </div>
                </div>
                <ArrowLeft className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
