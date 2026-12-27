'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  collection,
  query,
  where,
  limit,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, WORKSPACE_ID } from '@/lib/firebase';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { logAuditAction } from '@/lib/audit';
import { CRISIS_SCENARIOS } from '@/lib/data/departments-and-reputation';
import WorkspaceAuthGate from '@/components/workspace/WorkspaceAuthGate';
import { Plus, Sparkles, Loader2, Trash2, X, ShieldAlert, Save } from 'lucide-react';

interface CrisisDoc {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'monitoring' | 'active' | 'contained' | 'resolved';
  spokesperson?: string;
  situationSummary: string;
  aiAdvisory?: string;
  decisionsLog?: string;
}

const SEV_AR: Record<CrisisDoc['severity'], { label: string; cls: string }> = {
  low: { label: 'منخفضة', cls: 'text-slate-600' },
  medium: { label: 'متوسطة', cls: 'text-amber-700' },
  high: { label: 'مرتفعة', cls: 'text-rose-700' },
  critical: { label: 'حرجة', cls: 'text-rose-800 font-extrabold' },
};

const STATUS_AR: Record<CrisisDoc['status'], string> = {
  monitoring: 'تحت الرصد',
  active: 'أزمة نشطة',
  contained: 'تم الاحتواء',
  resolved: 'مغلقة / تعافي',
};

export default function CrisisPage() {
  const { user, profile, authReady, isAdmin, isTeamMember } = useFirebase();
  const { showToast } = useToast();

  const [crises, setCrises] = useState<CrisisDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [advisingId, setAdvisingId] = useState<string | null>(null);
  const [decisionDrafts, setDecisionDrafts] = useState<Record<string, string>>({});

  // New form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('أزمات الاتصال والإشاعات');
  const [severity, setSeverity] = useState<CrisisDoc['severity']>('high');
  const [spokesperson, setSpokesperson] = useState('');
  const [situationSummary, setSituationSummary] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCrises = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'crises'), where('workspaceId', '==', WORKSPACE_ID), limit(50))
      );
      const rows = snap.docs.map((d) => ({ ...(d.data() as Omit<CrisisDoc, 'id'>), id: d.id }));
      setCrises(rows);
      const drafts: Record<string, string> = {};
      rows.forEach((r) => {
        drafts[r.id] = r.decisionsLog || '';
      });
      setDecisionDrafts(drafts);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'crises');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) void loadCrises();
  }, [authReady, user, loadCrises]);

  const handleCreate = async () => {
    if (!user || title.trim().length < 2 || situationSummary.trim().length < 4) {
      showToast('أدخل عنوان الأزمة وملخص الموقف', 'info');
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'crises'), {
        workspaceId: WORKSPACE_ID,
        ownerId: user.uid,
        title: title.trim().slice(0, 200),
        category: category.trim().slice(0, 120),
        severity,
        status: 'active',
        spokesperson: spokesperson.trim().slice(0, 120),
        situationSummary: situationSummary.trim().slice(0, 4000),
        aiAdvisory: '',
        decisionsLog: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAuditAction(profile, 'فتح ملف أزمة جديدة', 'crises', title.trim());
      showToast('تم فتح ملف الأزمة في غرفة العمليات', 'success');
      setTitle('');
      setSpokesperson('');
      setSituationSummary('');
      setShowForm(false);
      await loadCrises();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'crises');
    } finally {
      setSaving(false);
    }
  };

  const handleGetAdvisory = async (crisis: CrisisDoc) => {
    setAdvisingId(crisis.id);
    try {
      const res = await fetch('/api/ai/crisis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: crisis.title,
          category: crisis.category,
          severity: crisis.severity,
          summary: crisis.situationSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذّر توليد استشارة الأزمة');

      const advisory = String(data.advisory || '').slice(0, 9800);
      await updateDoc(doc(db, 'crises', crisis.id), {
        aiAdvisory: advisory,
        updatedAt: serverTimestamp(),
      });
      showToast('تم توليد استشارة Gemini وحفظها داخل ملف الأزمة', 'success');
      await loadCrises();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذّر الاتصال بمستشار الأزمات', 'error');
    } finally {
      setAdvisingId(null);
    }
  };

  const handleSaveDecisions = async (crisis: CrisisDoc, nextStatus?: CrisisDoc['status']) => {
    try {
      await updateDoc(doc(db, 'crises', crisis.id), {
        status: nextStatus || crisis.status,
        decisionsLog: (decisionDrafts[crisis.id] ?? crisis.decisionsLog ?? '').slice(0, 5000),
        updatedAt: serverTimestamp(),
      });
      showToast('تم حفظ القرارات وحالة الأزمة', 'success');
      await loadCrises();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `crises/${crisis.id}`);
    }
  };

  const handleDelete = async (crisis: CrisisDoc) => {
    try {
      await deleteDoc(doc(db, 'crises', crisis.id));
      showToast('تم حذف ملف الأزمة', 'info');
      await loadCrises();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `crises/${crisis.id}`);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6">
        <div>
          <h2 className="font-cairo font-extrabold text-xl text-[#0B254E]">مركز إدارة الأزمات</h2>
          <p className="text-sm text-slate-600 mt-1">
            غرفة عمليات موحّدة لتوثيق القرارات واستشارة Gemini المستند إلى مكتبة الأزمات العشر ومنهجية Coombs وPRSA.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold shrink-0"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? 'إغلاق' : 'فتح ملف أزمة'}</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="md:col-span-2 space-y-1">
              <span className="font-bold text-slate-700">عنوان الأزمة</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">الخطورة</span>
              <select value={severity} onChange={(e) => setSeverity(e.target.value as CrisisDoc['severity'])} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white">
                <option value="low">منخفضة</option>
                <option value="medium">متوسطة</option>
                <option value="high">مرتفعة</option>
                <option value="critical">حرجة</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">التصنيف</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white">
                <option value="أزمات الاتصال والإشاعات">أزمات الاتصال والإشاعات</option>
                <option value="أزمات السمعة المؤسسية">أزمات السمعة المؤسسية</option>
                <option value="الأزمات الإلكترونية وتسريب البيانات">الأزمات الإلكترونية وتسريب البيانات</option>
                <option value="أزمات السلامة والحوادث والكوارث">أزمات السلامة والحوادث والكوارث</option>
                <option value="الأزمات التشغيلية والمالية">الأزمات التشغيلية والمالية</option>
              </select>
            </label>
            <label className="md:col-span-2 space-y-1">
              <span className="font-bold text-slate-700">المتحدث الرسمي المعتمد</span>
              <input value={spokesperson} onChange={(e) => setSpokesperson(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
            </label>
          </div>
          <textarea rows={4} value={situationSummary} onChange={(e) => setSituationSummary(e.target.value)} placeholder="اشرح الحقائق المؤكدة فقط وما هو قيد التحقق..." className="w-full px-3.5 py-3 rounded-lg border border-slate-200 text-sm" />
          <button onClick={() => void handleCreate()} disabled={saving} className="px-5 py-2.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white font-bold">
            {saving ? 'جاري الفتح...' : 'فتح الملف وحفظه'}
          </button>
        </div>
      )}

      {/* Active Files */}
      {loading ? (
        <div className="py-10 text-center text-slate-500 text-sm">جاري تحميل ملفات الأزمات...</div>
      ) : crises.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">
          لا توجد ملفات أزمات مفتوحة حالياً.
        </div>
      ) : (
        <div className="space-y-5">
          {crises.map((c) => {
            const canEdit = isTeamMember || c.ownerId === user.uid;
            return (
              <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <ShieldAlert className="w-4 h-4 text-rose-600" />
                      <span>{c.category}</span>
                      <span>·</span>
                      <span className={SEV_AR[c.severity].cls}>الخطورة: {SEV_AR[c.severity].label}</span>
                      <span>·</span>
                      <span className="font-bold text-[#0066B3]">{STATUS_AR[c.status]}</span>
                    </div>
                    <h3 className="font-cairo font-bold text-lg text-[#0B254E] mt-1">{c.title}</h3>
                    {c.spokesperson && <p className="text-xs text-slate-500">المتحدث: {c.spokesperson}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {canEdit && (
                      <button
                        onClick={() => void handleGetAdvisory(c)}
                        disabled={advisingId === c.id}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white font-bold disabled:opacity-60"
                      >
                        {advisingId === c.id ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FFB82B]" /> : <Sparkles className="w-3.5 h-3.5 text-[#FFB82B]" />}
                        <span>استشارة Gemini</span>
                      </button>
                    )}
                    {isAdmin && (
                      <button onClick={() => void handleDelete(c)} className="p-2 text-slate-400 hover:text-rose-600" aria-label="حذف">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{c.situationSummary}</p>

                {c.aiAdvisory && (
                  <div className="bg-[#F5F8FC] border border-slate-200 rounded-xl p-4 space-y-1.5">
                    <p className="text-xs font-bold text-[#0066B3]">
                      توصية مستشار الأزمات (Gemini) — مسودة تتطلب اعتماد المتحدث الرسمي:
                    </p>
                    <pre className="whitespace-pre-wrap font-tajawal text-sm text-slate-700 leading-relaxed max-h-72 overflow-y-auto">
                      {c.aiAdvisory}
                    </pre>
                  </div>
                )}

                {canEdit && (
                  <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
                    <label className="block space-y-1">
                      <span className="font-bold text-slate-700">سجل القرارات والمتابعة</span>
                      <textarea
                        rows={2}
                        value={decisionDrafts[c.id] ?? ''}
                        onChange={(e) => setDecisionDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                      />
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => void handleSaveDecisions(c)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0066B3] text-white font-bold">
                        <Save className="w-3.5 h-3.5" />
                        <span>حفظ القرارات</span>
                      </button>
                      <button onClick={() => void handleSaveDecisions(c, 'contained')} className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-50">
                        تحديث إلى: تم الاحتواء
                      </button>
                      <button onClick={() => void handleSaveDecisions(c, 'resolved')} className="px-3 py-2 rounded-lg border border-emerald-200 text-emerald-700 font-bold hover:bg-emerald-50">
                        إغلاق الأزمة
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Reference: 5 Arabic Scenarios from Student 1 PDF */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <h3 className="font-cairo font-bold text-base text-[#0B254E]">
          مرجع سريع: سيناريوهات الأزمات العربية (5 حالات تدريبية)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {CRISIS_SCENARIOS.map((s) => (
            <div key={s.id} className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200 space-y-1.5">
              <p className="font-cairo font-bold text-sm text-[#0B254E]">{s.title}</p>
              <p className="text-[11px] text-[#0066B3] font-semibold">{s.year} · {s.lessons.slice(0, 60)}</p>
              <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">{s.summary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
