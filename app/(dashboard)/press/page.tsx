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
import WorkspaceAuthGate from '@/components/workspace/WorkspaceAuthGate';
import MediaAttachmentField, { type MediaAttachmentValue } from '@/components/ui/MediaAttachmentField';
import MediaPreview, { type MediaType } from '@/components/ui/MediaPreview';
import {
  Plus,
  Sparkles,
  Loader2,
  CheckCircle2,
  Send,
  Trash2,
  Save,
  X,
} from 'lucide-react';

interface PressReleaseDoc {
  id: string;
  ownerId: string;
  authorName: string;
  title: string;
  sector?: string;
  content: string;
  spokesperson?: string;
  status: 'draft' | 'pending_review' | 'approved' | 'distributed';
  reachCount?: number;
  openRate?: number;
  aiGenerated: boolean;
  reviewNote?: string;
  mediaUrl?: string;
  mediaType?: MediaType;
  mediaCaption?: string;
}

const STATUS_MAP: Record<PressReleaseDoc['status'], { label: string; color: string }> = {
  draft: { label: 'مسودة', color: 'text-slate-600' },
  pending_review: { label: 'بانتظار المراجعة', color: 'text-amber-700' },
  approved: { label: 'معتمد', color: 'text-emerald-700' },
  distributed: { label: 'موزّع على الصحفيين', color: 'text-[#0066B3]' },
};

export default function PressPage() {
  const { user, profile, authReady, isApprover, isAdmin } = useFirebase();
  const { showToast } = useToast();

  const [items, setItems] = useState<PressReleaseDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | PressReleaseDoc['status']>('all');
  const [showForm, setShowForm] = useState(false);

  // Form
  const [title, setTitle] = useState('');
  const [sector, setSector] = useState('عام');
  const [spokesperson, setSpokesperson] = useState('');
  const [content, setContent] = useState('');
  const [aiGenerated, setAiGenerated] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [media, setMedia] = useState<MediaAttachmentValue>({
    mediaUrl: '',
    mediaType: 'image',
    mediaCaption: '',
  });

  const loadPress = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'pressReleases'),
          where('workspaceId', '==', WORKSPACE_ID),
          limit(100)
        )
      );
      setItems(
        snap.docs.map((d) => ({ ...(d.data() as Omit<PressReleaseDoc, 'id'>), id: d.id }))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'pressReleases');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) void loadPress();
  }, [authReady, user, loadPress]);

  const handleGenerateAI = async () => {
    if (!title.trim()) {
      showToast('أدخل عنوان البيان الصحفي أولاً لتوجيه Gemini', 'info');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'press_release',
          title: title.trim(),
          tone: 'رسمية إخبارية',
          content: content.trim() || `صياغة مسودة بيان صحفي بعنوان: ${title.trim()}`,
          context: `الجمهور: الصحفيون ووسائل الإعلام. القطاع: ${sector}. المتحدث: ${spokesperson || 'لم يحدد بعد'}.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذّر توليد المسودة');
      setContent(data.text || '');
      setAiGenerated(true);
      showToast('تم إنشاء مسودة البيان عبر Gemini — راجعها قبل الإرسال', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذّر الاتصال بـ Gemini', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreate = async (status: 'draft' | 'pending_review') => {
    if (!user || title.trim().length < 2 || content.trim().length < 2) {
      showToast('يرجى إدخال العنوان ونص البيان الصحفي', 'info');
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'pressReleases'), {
        workspaceId: WORKSPACE_ID,
        ownerId: user.uid,
        authorName: (profile?.displayName || user.displayName || 'مستخدم بوصلة').slice(0, 120),
        title: title.trim().slice(0, 220),
        sector: sector.trim().slice(0, 120),
        spokesperson: spokesperson.trim().slice(0, 140),
        content: content.trim().slice(0, 15000),
        status,
        reachCount: 0,
        openRate: 0,
        aiGenerated,
        ...(media.mediaUrl
          ? {
              mediaUrl: media.mediaUrl,
              mediaType: media.mediaType,
              mediaCaption: media.mediaCaption.slice(0, 300),
            }
          : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAuditAction(profile, status === 'pending_review' ? 'إرسال بيان صحفي للمراجعة' : 'إنشاء مسودة بيان صحفي', 'pressReleases', title.trim());
      showToast(status === 'pending_review' ? 'تم إرسال البيان للمراجعة' : 'تم حفظ المسودة بنجاح', 'success');
      setTitle('');
      setSpokesperson('');
      setContent('');
      setAiGenerated(false);
      setMedia({ mediaUrl: '', mediaType: 'image', mediaCaption: '' });
      setShowForm(false);
      await loadPress();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'pressReleases');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (item: PressReleaseDoc, newStatus: PressReleaseDoc['status']) => {
    if (!user) return;
    try {
      if (isApprover) {
        await updateDoc(doc(db, 'pressReleases', item.id), {
          status: newStatus,
          updatedAt: serverTimestamp(),
        });
      } else if (item.ownerId === user.uid && (newStatus === 'draft' || newStatus === 'pending_review')) {
        await updateDoc(doc(db, 'pressReleases', item.id), {
          status: newStatus,
          updatedAt: serverTimestamp(),
        });
      } else {
        showToast('اعتماد أو توزيع البيان يتطلب صلاحية مشرف أو منسقة جودة', 'info');
        return;
      }
      await logAuditAction(profile, `تغيير حالة البيان إلى ${STATUS_MAP[newStatus].label}`, 'pressReleases', item.title);
      showToast(`تم تحديث الحالة إلى: ${STATUS_MAP[newStatus].label}`, 'success');
      await loadPress();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `pressReleases/${item.id}`);
    }
  };

  const handleDelete = async (item: PressReleaseDoc) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'pressReleases', item.id));
      await logAuditAction(profile, 'حذف بيان صحفي', 'pressReleases', item.title);
      showToast('تم حذف البيان', 'info');
      await loadPress();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `pressReleases/${item.id}`);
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

  const filtered = items.filter((i) => (filter === 'all' ? true : i.status === filter));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6">
        <div>
          <h2 className="font-cairo font-extrabold text-xl text-[#0B254E]">إدارة البيانات الصحفية</h2>
          <p className="text-sm text-slate-600 mt-1">
            دورة العمل الكاملة: مسودة ← مراجعة بشرية ← اعتماد رسمي ← توزيع على الصحفيين.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold shrink-0"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? 'إغلاق النموذج' : 'بيان صحفي جديد'}</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <label className="md:col-span-2 space-y-1">
              <span className="font-bold text-slate-700">عنوان البيان الصحفي</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: إعلان إطلاق حملة توعوية لطلاب الجامعات"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">القطاع</span>
              <input
                type="text"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs">
            <span className="font-bold text-slate-700">المتحدث الرسمي / الصفة (اختياري)</span>
            <input
              type="text"
              value={spokesperson}
              onChange={(e) => setSpokesperson(e.target.value)}
              placeholder="يُضاف بعد الاعتماد الرسمي"
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
            />
          </label>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">نص البيان الصحفي (أو النقاط الأساسية لتوليده)</span>
              <button
                type="button"
                onClick={() => void handleGenerateAI()}
                disabled={generating}
                className="inline-flex items-center gap-1.5 text-[#0066B3] hover:text-[#0B254E] font-bold"
              >
                {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#FFB82B]" />}
                <span>صياغة مسودة بـ Gemini</span>
              </button>
            </div>
            <textarea
              rows={7}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="اكتب متن البيان الصحفي أو النقاط المؤكدة..."
              className="w-full px-3.5 py-3 rounded-lg border border-slate-200 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
            />
          </div>
          <MediaAttachmentField
            value={media}
            onChange={setMedia}
            defaultPrompt={title || content.slice(0, 180)}
            defaultAspect="16:9"
            onError={(msg) => showToast(msg, 'error')}
            onSuccess={(msg) => showToast(msg, 'success')}
          />
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => void handleCreate('draft')}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 hover:border-[#0B254E] text-[#0B254E] text-xs font-bold"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ كمسودة</span>
            </button>
            <button
              onClick={() => void handleCreate('pending_review')}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0066B3] hover:bg-[#0B254E] text-white text-xs font-bold"
            >
              <Send className="w-3.5 h-3.5" />
              <span>إرسال للمراجعة والاعتماد</span>
            </button>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { id: 'all', label: `الكل (${items.length})` },
          { id: 'draft', label: 'مسودات' },
          { id: 'pending_review', label: 'بانتظار المراجعة' },
          { id: 'approved', label: 'معتمد' },
          { id: 'distributed', label: 'موزّع' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id as typeof filter)}
            className={`px-3 py-1.5 rounded-lg font-semibold ${
              filter === f.id
                ? 'bg-[#0B254E] text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="py-12 text-center text-slate-500 text-sm">جاري جلب البيانات الصحفية...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">
          لا توجد بيانات صحفية مطابقة حالياً. أنشئ بياناً جديداً أو هيّئ البيانات التجريبية من صفحة الإدارة.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article key={item.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="font-cairo font-bold text-lg text-[#0B254E]">{item.title}</h3>
                  <p className="text-xs text-slate-500">
                    {item.sector || 'عام'} · بواسطة: {item.authorName} ·{' '}
                    <span className={`font-bold ${STATUS_MAP[item.status].color}`}>
                      {STATUS_MAP[item.status].label}
                    </span>
                    {item.aiGenerated ? ' · مسودة أولية بـ Gemini' : ''}
                    {item.reachCount ? ` · وصول: ${item.reachCount.toLocaleString('en-US')}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {item.status === 'draft' && item.ownerId === user.uid && (
                    <button
                      onClick={() => void handleStatusChange(item, 'pending_review')}
                      className="px-3 py-1.5 rounded-lg bg-[#0066B3] text-white font-bold"
                    >
                      إرسال للمراجعة
                    </button>
                  )}
                  {isApprover && item.status === 'pending_review' && (
                    <button
                      onClick={() => void handleStatusChange(item, 'approved')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>اعتماد</span>
                    </button>
                  )}
                  {isApprover && item.status === 'approved' && (
                    <button
                      onClick={() => void handleStatusChange(item, 'distributed')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B254E] text-white font-bold"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>تسجيل كموزّع</span>
                    </button>
                  )}
                  {(isAdmin || (item.ownerId === user.uid && item.status === 'draft')) && (
                    <button
                      onClick={() => void handleDelete(item)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{item.content}</p>
              <MediaPreview
                mediaUrl={item.mediaUrl}
                mediaType={item.mediaType}
                mediaCaption={item.mediaCaption}
              />
              {item.reviewNote && (
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  <strong>ملاحظة المراجعة:</strong> {item.reviewNote}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
