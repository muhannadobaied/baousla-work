'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  collection,
  query,
  where,
  limit,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, WORKSPACE_ID } from '@/lib/firebase';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import WorkspaceAuthGate from '@/components/workspace/WorkspaceAuthGate';
import { Sparkles, Loader2, Trash2, AlertTriangle, Radio } from 'lucide-react';

interface RadarDoc {
  id: string;
  ownerId: string;
  sourceName: string;
  channel: 'صحافة' | 'تواصل اجتماعي' | 'تلفزيون وإذاعة' | 'إخباري إلكتروني';
  text: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  riskLevel: 'low' | 'medium' | 'high';
  dialectNote?: string;
  aiSummary?: string;
  recommendedAction?: string;
  reach?: number;
}

const SENTIMENT_AR: Record<RadarDoc['sentiment'], { label: string; cls: string }> = {
  positive: { label: 'إيجابي', cls: 'text-emerald-700' },
  neutral: { label: 'محايد', cls: 'text-[#0066B3]' },
  negative: { label: 'سلبي', cls: 'text-rose-700' },
};

const RISK_AR: Record<RadarDoc['riskLevel'], string> = {
  low: 'منخفض',
  medium: 'متوسط',
  high: 'عالٍ — يتطلب انتباهاً',
};

export default function RadarPage() {
  const { user, authReady, isApprover } = useFirebase();
  const { showToast } = useToast();

  const [mentions, setMentions] = useState<RadarDoc[]>([]);
  const [loading, setLoading] = useState(false);

  // Analyzer form
  const [sourceName, setSourceName] = useState('');
  const [channel, setChannel] = useState<RadarDoc['channel']>('تواصل اجتماعي');
  const [text, setText] = useState('');
  const [reach, setReach] = useState('0');
  const [analyzing, setAnalyzing] = useState(false);

  const loadMentions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'radarMentions'), where('workspaceId', '==', WORKSPACE_ID), limit(100))
      );
      setMentions(snap.docs.map((d) => ({ ...(d.data() as Omit<RadarDoc, 'id'>), id: d.id })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'radarMentions');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) void loadMentions();
  }, [authReady, user, loadMentions]);

  const handleAnalyzeAndSave = async () => {
    if (!user || !sourceName.trim() || text.trim().length < 4) {
      showToast('أدخل اسم المصدر والنص المرصود أولاً', 'info');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await fetch('/api/ai/sentiment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceName: sourceName.trim(),
          channel,
          text: text.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذّر تحليل المشاعر');

      const sentiment: RadarDoc['sentiment'] =
        data.sentiment === 'positive' || data.sentiment === 'negative' ? data.sentiment : 'neutral';
      const riskLevel: RadarDoc['riskLevel'] =
        data.riskLevel === 'high' || data.riskLevel === 'medium' ? data.riskLevel : 'low';

      await addDoc(collection(db, 'radarMentions'), {
        workspaceId: WORKSPACE_ID,
        ownerId: user.uid,
        sourceName: sourceName.trim().slice(0, 140),
        channel,
        text: text.trim().slice(0, 4000),
        sentiment,
        riskLevel,
        dialectNote: String(data.dialectNote || '').slice(0, 300),
        aiSummary: String(data.aiSummary || '').slice(0, 1000),
        recommendedAction: String(data.recommendedAction || '').slice(0, 1000),
        reach: Math.max(0, Math.floor(Number(reach) || 0)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      showToast(`تم التحليل والحفظ: ${SENTIMENT_AR[sentiment].label} (خطورة: ${RISK_AR[riskLevel]})`, 'success');
      setSourceName('');
      setText('');
      setReach('0');
      await loadMentions();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'حدث خطأ أثناء التحليل', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (m: RadarDoc) => {
    try {
      await deleteDoc(doc(db, 'radarMentions', m.id));
      showToast('تم حذف السجل', 'info');
      await loadMentions();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `radarMentions/${m.id}`);
    }
  };

  if (!authReady) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#0066B3]" />
        <span>جاري التحميل...</span>
      </div>
    );
  }
  if (!user) return <WorkspaceAuthGate />;

  const highRiskCount = mentions.filter((m) => m.riskLevel === 'high').length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-cairo font-extrabold text-xl text-[#0B254E]">رادار الإعلام وتحليل المشاعر (Gemini)</h2>
          <p className="text-sm text-slate-600 mt-1">
            ألصق أي خبر أو تعليق بالعربية أو باللهجات المحلية ليحلّله Gemini فوراً ويصنّف النبرة ومستوى المخاطرة ويحفظه في قاعدة البيانات.
          </p>
        </div>
        {highRiskCount > 0 && (
          <div className="flex items-center gap-2 text-xs font-bold text-rose-700 shrink-0">
            <AlertTriangle className="w-4 h-4" />
            <span>{highRiskCount} تنبيهات عالية الخطورة</span>
          </div>
        )}
      </div>

      {/* Analyzer Box */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="font-cairo font-bold text-base text-[#0B254E] flex items-center gap-2">
          <Radio className="w-4 h-4 text-[#0066B3]" />
          <span>إدخال نص جديد للرصد والتحليل</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-slate-700">اسم المصدر أو المنصة</span>
            <input
              type="text"
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              placeholder="مثال: تعليقات الطلاب / صحيفة رقمية"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">القناة</span>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as RadarDoc['channel'])}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
            >
              <option value="تواصل اجتماعي">تواصل اجتماعي</option>
              <option value="إخباري إلكتروني">إخباري إلكتروني</option>
              <option value="صحافة">صحافة</option>
              <option value="تلفزيون وإذاعة">تلفزيون وإذاعة</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">الوصول التقديري (اختياري)</span>
            <input
              type="number"
              min={0}
              value={reach}
              onChange={(e) => setReach(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
            />
          </label>
        </div>
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="ألصق الخبر أو التغريدة أو التعليق العربي هنا..."
          className="w-full px-3.5 py-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
        />
        <button
          onClick={() => void handleAnalyzeAndSave()}
          disabled={analyzing}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold disabled:opacity-60"
        >
          {analyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#FFB82B]" />
              <span>جاري التحليل بـ Gemini والحفظ...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-[#FFB82B]" />
              <span>تحليل المشاعر وحفظ في الرادار</span>
            </>
          )}
        </button>
      </div>

      {/* Results List */}
      {loading ? (
        <div className="py-10 text-center text-slate-500 text-sm">جاري جلب مواد الرادار...</div>
      ) : mentions.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">
          لا توجد مواد مرصودة بعد.
        </div>
      ) : (
        <div className="space-y-3.5">
          {mentions.map((m) => (
            <div
              key={m.id}
              className={`bg-white border rounded-2xl p-5 space-y-2.5 ${
                m.riskLevel === 'high' ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#0B254E]">
                  {m.sourceName} · {m.channel}
                  {m.dialectNote ? ` · ${m.dialectNote}` : ''}
                </span>
                <div className="flex items-center gap-3">
                  <span className={`font-bold ${SENTIMENT_AR[m.sentiment].cls}`}>
                    {SENTIMENT_AR[m.sentiment].label}
                  </span>
                  <span className={m.riskLevel === 'high' ? 'text-rose-700 font-bold' : 'text-slate-500'}>
                    الخطورة: {RISK_AR[m.riskLevel]}
                  </span>
                  {(isApprover || m.ownerId === user.uid) && (
                    <button
                      onClick={() => void handleDelete(m)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">{m.text}</p>
              {(m.aiSummary || m.recommendedAction) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs text-slate-600">
                  {m.aiSummary && (
                    <p>
                      <strong className="text-[#0B254E]">ملخص Gemini:</strong> {m.aiSummary}
                    </p>
                  )}
                  {m.recommendedAction && (
                    <p>
                      <strong className="text-[#0B254E]">الإجراء المقترح (للمراجعة):</strong> {m.recommendedAction}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
