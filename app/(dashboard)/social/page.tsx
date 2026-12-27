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
import WorkspaceAuthGate from '@/components/workspace/WorkspaceAuthGate';
import MediaAttachmentField, { type MediaAttachmentValue } from '@/components/ui/MediaAttachmentField';
import MediaPreview, { type MediaType } from '@/components/ui/MediaPreview';
import { Plus, Sparkles, Loader2, Trash2, X, Calendar } from 'lucide-react';

interface SocialPostDoc {
  id: string;
  ownerId: string;
  platform: 'X' | 'LinkedIn' | 'Instagram' | 'Facebook';
  content: string;
  scheduledDate: string;
  campaign?: string;
  status: 'draft' | 'pending_review' | 'scheduled' | 'published';
  engagements?: number;
  mediaUrl?: string;
  mediaType?: MediaType;
  mediaCaption?: string;
}

const STATUS_AR: Record<SocialPostDoc['status'], string> = {
  draft: 'مسودة',
  pending_review: 'بانتظار المراجعة',
  scheduled: 'مجدول',
  published: 'منشور',
};

export default function SocialPage() {
  const { user, authReady, isApprover } = useFirebase();
  const { showToast } = useToast();

  const [posts, setPosts] = useState<SocialPostDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [platform, setPlatform] = useState<SocialPostDoc['platform']>('Instagram');
  const [campaign, setCampaign] = useState('تحقّق قبل أن تشارك');
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [content, setContent] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [media, setMedia] = useState<MediaAttachmentValue>({
    mediaUrl: '',
    mediaType: 'image',
    mediaCaption: '',
  });

  const loadPosts = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'socialPosts'), where('workspaceId', '==', WORKSPACE_ID), limit(100))
      );
      setPosts(snap.docs.map((d) => ({ ...(d.data() as Omit<SocialPostDoc, 'id'>), id: d.id })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'socialPosts');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) void loadPosts();
  }, [authReady, user, loadPosts]);

  const handleGenerate = async () => {
    if (!content.trim() && !campaign.trim()) {
      showToast('أدخل فكرة المنشور أو اسم الحملة أولاً', 'info');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'social',
          title: campaign,
          tone: 'شبابية واضحة',
          content: content.trim() || campaign,
          context: `صياغة منشور مخصص لمنصة ${platform} فقط.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذّر توليد المنشور');
      setContent((data.text || '').slice(0, 3800));
      showToast('تم اقتراح الصياغة عبر Gemini — راجعها قبل الجدولة', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'حدث خطأ مع Gemini', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreate = async () => {
    if (!user || content.trim().length < 2) {
      showToast('أدخل نص المنشور أولاً', 'info');
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'socialPosts'), {
        workspaceId: WORKSPACE_ID,
        ownerId: user.uid,
        platform,
        content: content.trim().slice(0, 4000),
        scheduledDate: scheduledDate || new Date().toISOString().slice(0, 10),
        campaign: campaign.trim().slice(0, 140),
        status: 'scheduled',
        engagements: 0,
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
      showToast('تم حفظ وجدولة المنشور', 'success');
      setContent('');
      setMedia({ mediaUrl: '', mediaType: 'image', mediaCaption: '' });
      setShowForm(false);
      await loadPosts();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'socialPosts');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (post: SocialPostDoc, status: SocialPostDoc['status']) => {
    try {
      await updateDoc(doc(db, 'socialPosts', post.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast(`تم تحديث الحالة إلى: ${STATUS_AR[status]}`, 'success');
      await loadPosts();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `socialPosts/${post.id}`);
    }
  };

  const handleDelete = async (post: SocialPostDoc) => {
    try {
      await deleteDoc(doc(db, 'socialPosts', post.id));
      showToast('تم حذف المنشور', 'info');
      await loadPosts();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `socialPosts/${post.id}`);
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
          <h2 className="font-cairo font-extrabold text-xl text-[#0B254E]">إدارة منصات التواصل الاجتماعي</h2>
          <p className="text-sm text-slate-600 mt-1">
            تنظيم وجدولة المنشورات لـ X و LinkedIn و Instagram و Facebook. النشر المباشر مؤجل للمرحلة الثانية من خارطة الطريق.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold shrink-0"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? 'إغلاق' : 'جدولة منشور'}</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">المنصة</span>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as SocialPostDoc['platform'])}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
              >
                <option value="Instagram">Instagram</option>
                <option value="Facebook">Facebook</option>
                <option value="X">X</option>
                <option value="LinkedIn">LinkedIn</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">الحملة</span>
              <input
                type="text"
                value={campaign}
                onChange={(e) => setCampaign(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">تاريخ الجدولة</span>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
              />
            </label>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">نص المنشور</span>
              <button
                type="button"
                onClick={() => void handleGenerate()}
                disabled={generating}
                className="inline-flex items-center gap-1.5 text-[#0066B3] font-bold hover:text-[#0B254E]"
              >
                {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#FFB82B]" />}
                <span>تكييف النص بـ Gemini</span>
              </button>
            </div>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="اكتب مسودة المنشور هنا..."
              className="w-full px-3.5 py-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
            />
          </div>
          <MediaAttachmentField
            value={media}
            onChange={setMedia}
            defaultPrompt={campaign || content.slice(0, 180)}
            defaultAspect="1:1"
            onError={(msg) => showToast(msg, 'error')}
            onSuccess={(msg) => showToast(msg, 'success')}
          />
          <button
            onClick={() => void handleCreate()}
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#0066B3] hover:bg-[#0B254E] text-white text-xs font-bold"
          >
            {saving ? 'جاري الحفظ...' : 'حفظ المنشور في التقويم'}
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-slate-500 text-sm">جاري جلب المنشورات...</div>
      ) : posts.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">
          لا توجد منشورات مجدولة بعد.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {posts.map((post) => {
            const canEdit = isApprover || post.ownerId === user.uid;
            return (
              <div key={post.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-bold text-[#0B254E]">
                      {post.platform} · {post.campaign || 'عام'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      {post.scheduledDate}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{post.content}</p>
                  <MediaPreview
                    mediaUrl={post.mediaUrl}
                    mediaType={post.mediaType}
                    mediaCaption={post.mediaCaption}
                    compact
                  />
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                  <span className="font-semibold text-[#0066B3]">{STATUS_AR[post.status]}</span>
                  {canEdit && (
                    <div className="flex items-center gap-2">
                      {post.status !== 'published' && (
                        <button
                          onClick={() => void handleUpdateStatus(post, 'published')}
                          className="text-emerald-700 font-bold hover:underline"
                        >
                          توثيق كمنشور
                        </button>
                      )}
                      <button
                        onClick={() => void handleDelete(post)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        aria-label="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
