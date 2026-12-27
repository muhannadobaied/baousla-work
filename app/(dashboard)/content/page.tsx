'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, WORKSPACE_ID } from '@/lib/firebase';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { logAuditAction } from '@/lib/audit';
import WorkspaceAuthGate from '@/components/workspace/WorkspaceAuthGate';
import MediaAttachmentField, { type MediaAttachmentValue } from '@/components/ui/MediaAttachmentField';
import { Sparkles, Loader2, Save, Copy, Check, ArrowLeft, FileText } from 'lucide-react';

type StudioMode = 'press_release' | 'social' | 'rewrite' | 'proofread';

const MODES: Array<{ id: StudioMode; label: string; desc: string }> = [
  { id: 'press_release', label: 'بيان صحفي', desc: 'صياغة مسودة رسمية وفق الهرم المقلوب' },
  { id: 'social', label: 'منشورات تواصل', desc: 'نسخ مناسبة لـ X و LinkedIn و Instagram و Facebook' },
  { id: 'rewrite', label: 'توحيد وإعادة صياغة', desc: 'تحويل النص لنبرة رسمية أو شبابية أو إخبارية' },
  { id: 'proofread', label: 'تدقيق لغوي وإملائي', desc: 'فحص الصياغة وتقويم الأخطاء دون تغيير المعنى' },
];

export default function ContentStudioPage() {
  const { user, profile, authReady } = useFirebase();
  const { showToast } = useToast();

  const [mode, setMode] = useState<StudioMode>('press_release');
  const [tone, setTone] = useState('رسمية متوازنة');
  const [audience, setAudience] = useState('طلاب الجامعات والجمهور العام');
  const [title, setTitle] = useState('');
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [media, setMedia] = useState<MediaAttachmentValue>({
    mediaUrl: '',
    mediaType: 'image',
    mediaCaption: '',
  });

  const handleGenerate = async () => {
    if (!inputText.trim()) {
      showToast('أدخل النقاط الأساسية أو النص المطلوب أولاً', 'info');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          title: title.trim() || undefined,
          tone,
          content: inputText.trim(),
          context: `الجمهور المستهدف: ${audience}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذّر توليد المسودة');
      setOutputText(data.text || '');
      showToast('تم تجهيز المسودة الأولية — يُرجى مراجعتها وتدقيقها قبل الحفظ', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بـ Gemini';
      showToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveDraft = async (status: 'draft' | 'pending_review') => {
    if (!user || !outputText.trim()) return;
    setSaving(true);
    try {
      const mediaPayload = media.mediaUrl
        ? {
            mediaUrl: media.mediaUrl,
            mediaType: media.mediaType,
            mediaCaption: media.mediaCaption.slice(0, 300),
          }
        : {};

      if (mode === 'social') {
        await addDoc(collection(db, 'socialPosts'), {
          workspaceId: WORKSPACE_ID,
          ownerId: user.uid,
          platform: 'LinkedIn',
          content: outputText.trim().slice(0, 4000),
          scheduledDate: new Date().toISOString().slice(0, 10),
          campaign: (title.trim() || 'محتوى الاستوديو الذكي').slice(0, 140),
          status,
          engagements: 0,
          ...mediaPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await logAuditAction(profile, 'حفظ منشور من استوديو المحتوى', 'socialPosts', title || 'منشور جديد');
        showToast('تم حفظ المنشور في وحدة التواصل الاجتماعي', 'success');
      } else {
        const docTitle = (title.trim() || inputText.trim().slice(0, 80) || 'مسودة بيان صحفي').slice(0, 220);
        await addDoc(collection(db, 'pressReleases'), {
          workspaceId: WORKSPACE_ID,
          ownerId: user.uid,
          authorName: (profile?.displayName || user.displayName || 'مستخدم بوصلة').slice(0, 120),
          title: docTitle,
          sector: 'عام',
          content: outputText.trim().slice(0, 15000),
          spokesperson: '',
          status,
          reachCount: 0,
          openRate: 0,
          aiGenerated: true,
          ...mediaPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await logAuditAction(
          profile,
          status === 'pending_review' ? 'إرسال مسودة من الاستوديو للمراجعة' : 'حفظ مسودة في الاستوديو',
          'pressReleases',
          docTitle
        );
        showToast(
          status === 'pending_review'
            ? 'تم إرسال المسودة إلى طابور المراجعة في الإدارة'
            : 'تم حفظ المسودة في وحدة البيانات الصحفية',
          'success'
        );
      }
      setMedia({ mediaUrl: '', mediaType: 'image', mediaCaption: '' });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'content-studio');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!outputText) return;
    await navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!authReady) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#0066B3]" />
        <span>جاري التحميل...</span>
      </div>
    );
  }

  if (!user) {
    return <WorkspaceAuthGate />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6">
        <div>
          <h2 className="font-cairo font-extrabold text-xl text-[#0B254E]">استوديو المحتوى الذكي (Gemini)</h2>
          <p className="text-sm text-slate-600 mt-1">
            يُعدّ المسودة الأولى (~80% من الصياغة) دون اختلاق أسماء أو أرقام، ثم تراجعها وتحفظها أو ترسلها للاعتماد.
          </p>
        </div>
        <Link
          href="/professional#templates"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F5F8FC] border border-slate-200 hover:border-[#0066B3] text-[#0B254E] text-xs font-bold shrink-0"
        >
          <FileText className="w-4 h-4 text-[#0066B3]" />
          <span>مكتبة القوالب العشرة</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Mode Selection */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`text-right p-4 rounded-xl border transition-colors ${
              mode === m.id
                ? 'bg-[#0B254E] text-white border-[#0B254E]'
                : 'bg-white text-[#0B254E] border-slate-200 hover:border-[#0066B3]'
            }`}
          >
            <p className="font-cairo font-bold text-sm">{m.label}</p>
            <p className={`text-xs mt-1 ${mode === m.id ? 'text-slate-300' : 'text-slate-500'}`}>
              {m.desc}
            </p>
          </button>
        ))}
      </div>

      {/* Workspace Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="font-cairo font-bold text-base text-[#0B254E]">المدخلات الأساسية</h3>

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold text-slate-700">عنوان الموضوع أو الحملة</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: إطلاق الحملة التوعوية تحقّق قبل أن تشارك"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1.5">
              <span className="font-bold text-slate-700">نبرة الخطاب</span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
              >
                <option value="رسمية متوازنة">رسمية متوازنة</option>
                <option value="إخبارية مباشرة">إخبارية مباشرة</option>
                <option value="شبابية تفاعلية">شبابية تفاعلية</option>
                <option value="توعوية مبسطة">توعوية مبسطة</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="font-bold text-slate-700">الجمهور المستهدف</span>
              <input
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-bold text-slate-700">
              {mode === 'rewrite' || mode === 'proofread'
                ? 'النص المراد معالجته'
                : 'النقاط والحقائق المؤكدة فقط'}
            </span>
            <textarea
              rows={8}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="اكتب الحقائق المؤكدة أو النص المسودة هنا. تذكّر: لا يختلق النظام أرقاماً أو تصريحات غير مزوّدة."
              className="w-full px-3.5 py-3 rounded-lg border border-slate-200 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
            />
          </label>

          <button
            onClick={() => void handleGenerate()}
            disabled={generating}
            className="w-full py-3 rounded-xl bg-[#0B254E] hover:bg-[#0066B3] text-white font-cairo font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#FFB82B]" />
                <span>جاري صياغة المسودة عبر Gemini...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#FFB82B]" />
                <span>توليد المسودة الأولية</span>
              </>
            )}
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-cairo font-bold text-base text-[#0B254E]">
                المخرج القابل للتعديل (مسودة)
              </h3>
              <p className="text-[11px] text-amber-700">
                القاعدة الذهبية: راجع كل اسم ورقم وتاريخ قبل الإرسال أو الاعتماد
              </p>
            </div>
            <button
              onClick={() => void handleCopy()}
              disabled={!outputText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
            </button>
          </div>

          <textarea
            rows={10}
            value={outputText}
            onChange={(e) => setOutputText(e.target.value)}
            placeholder="ستظهر مسودة Gemini هنا لتتمكن من تعديلها وصقلها بشرياً قبل الحفظ..."
            className="flex-1 w-full px-3.5 py-3 rounded-lg border border-slate-200 bg-[#F5F8FC]/60 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
          />

          <MediaAttachmentField
            value={media}
            onChange={setMedia}
            defaultPrompt={title || inputText.slice(0, 180)}
            defaultAspect={mode === 'social' ? '1:1' : '16:9'}
            onError={(msg) => showToast(msg, 'error')}
            onSuccess={(msg) => showToast(msg, 'success')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={() => void handleSaveDraft('draft')}
              disabled={!outputText.trim() || saving}
              className="py-2.5 px-4 rounded-lg border border-slate-300 hover:border-[#0B254E] text-[#0B254E] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>حفظ كمسودة</span>
            </button>
            <button
              onClick={() => void handleSaveDraft('pending_review')}
              disabled={!outputText.trim() || saving}
              className="py-2.5 px-4 rounded-lg bg-[#0066B3] hover:bg-[#0B254E] text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <span>إرسال للمراجعة والاعتماد</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
