'use client';

import React, { useState, useRef } from 'react';
import { Upload, Link2, Sparkles, Loader2, Trash2, Image as ImageIcon, Video } from 'lucide-react';
import MediaPreview, { isSafeMediaUrl, type MediaType } from './MediaPreview';

export interface MediaAttachmentValue {
  mediaUrl: string;
  mediaType: MediaType;
  mediaCaption: string;
}

interface MediaAttachmentFieldProps {
  value: MediaAttachmentValue;
  onChange: (next: MediaAttachmentValue) => void;
  defaultPrompt?: string;
  defaultAspect?: '16:9' | '1:1' | '4:3' | '9:16';
  onError?: (msg: string) => void;
  onSuccess?: (msg: string) => void;
}

type PickerTab = 'upload' | 'url' | 'ai';

const MAX_DATA_URL_CHARS = 440_000;

async function compressImageToDataUrl(source: string | File): Promise<string> {
  const img = new Image();
  let objectUrl: string | null = null;

  const src =
    typeof source === 'string'
      ? source
      : (objectUrl = URL.createObjectURL(source));

  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('تعذّر قراءة ملف الصورة.'));
      img.src = src;
    });

    const maxWidth = 1000;
    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('تعذّر معالجة الصورة في المتصفح.');
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.8;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > MAX_DATA_URL_CHARS && quality > 0.35) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > MAX_DATA_URL_CHARS) {
      const shrink = 0.72;
      const small = document.createElement('canvas');
      small.width = Math.max(1, Math.round(width * shrink));
      small.height = Math.max(1, Math.round(height * shrink));
      const sctx = small.getContext('2d');
      if (sctx) {
        sctx.drawImage(canvas, 0, 0, small.width, small.height);
        dataUrl = small.toDataURL('image/jpeg', 0.65);
      }
    }

    if (dataUrl.length > MAX_DATA_URL_CHARS) {
      throw new Error('حجم الصورة بعد الضغط لا يزال كبيراً. اختر صورة أصغر.');
    }

    return dataUrl;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

export default function MediaAttachmentField({
  value,
  onChange,
  defaultPrompt = '',
  defaultAspect = '16:9',
  onError,
  onSuccess,
}: MediaAttachmentFieldProps) {
  const [tab, setTab] = useState<PickerTab>('upload');
  const [urlInput, setUrlInput] = useState('');
  const [urlType, setUrlType] = useState<MediaType>('image');
  const [promptInput, setPromptInput] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '1:1' | '4:3' | '9:16'>(defaultAspect);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const reportError = (msg: string) => {
    if (onError) onError(msg);
  };
  const reportSuccess = (msg: string) => {
    if (onSuccess) onSuccess(msg);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      reportError('الصيغ المدعومة لرفع الصور هي PNG و JPG و WebP. للفيديو استخدم تبويب الرابط.');
      e.target.value = '';
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      onChange({
        mediaUrl: dataUrl,
        mediaType: 'image',
        mediaCaption: value.mediaCaption || file.name.replace(/\.[^.]+$/, ''),
      });
      reportSuccess('تم ضغط الصورة وإرفاقها بنجاح.');
    } catch (err) {
      reportError(err instanceof Error ? err.message : 'تعذّر معالجة الصورة.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleApplyUrl = () => {
    const cleaned = urlInput.trim();
    if (!cleaned || !/^https?:\/\//i.test(cleaned)) {
      reportError('أدخل رابطاً صالحاً يبدأ بـ https:// أو http://');
      return;
    }
    const inferredType: MediaType =
      urlType === 'video' ||
      /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(cleaned) ||
      /youtube\.com|youtu\.be|vimeo\.com/i.test(cleaned)
        ? 'video'
        : 'image';

    onChange({
      mediaUrl: cleaned.slice(0, 1500),
      mediaType: inferredType,
      mediaCaption: value.mediaCaption,
    });
    setUrlInput('');
    reportSuccess(inferredType === 'video' ? 'تم إرفاق رابط الفيديو.' : 'تم إرفاق رابط الصورة.');
  };

  const handleGenerateImage = async () => {
    const prompt = (promptInput || defaultPrompt).trim();
    if (prompt.length < 3) {
      reportError('اكتب وصفاً مختصراً للصورة المطلوبة أو أدخل عنوان المحتوى أولاً.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/ai/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, aspectRatio }),
      });
      const data = await res.json();
      if (!res.ok) {
        reportError(data.error || 'تعذّر توليد الصورة عبر Gemini.');
        return;
      }
      const compressed = await compressImageToDataUrl(data.dataUrl);
      onChange({
        mediaUrl: compressed,
        mediaType: 'image',
        mediaCaption: value.mediaCaption || 'صورة حملة مولدة بـ Gemini (تتطلب مراجعة)',
      });
      reportSuccess('تم توليد الصورة وإرفاقها — راجعها قبل النشر والاعتماد.');
    } catch {
      reportError('تعذّر الاتصال بخدمة توليد الصور.');
    } finally {
      setBusy(false);
    }
  };

  const hasMedia = Boolean(value.mediaUrl && isSafeMediaUrl(value.mediaUrl));

  return (
    <div className="rounded-xl border border-slate-200 bg-[#F5F8FC]/70 p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-[#0B254E]">المرفقات المرئية (صورة أو فيديو — اختياري)</span>
        {hasMedia && (
          <button
            type="button"
            onClick={() => onChange({ mediaUrl: '', mediaType: 'image', mediaCaption: '' })}
            className="inline-flex items-center gap-1 text-rose-600 hover:underline font-semibold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>إزالة المرفق</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-lg border border-slate-200 w-fit">
        <button
          type="button"
          onClick={() => setTab('upload')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold cursor-pointer transition-colors ${
            tab === 'upload' ? 'bg-[#0B254E] text-white' : 'text-slate-600 hover:text-[#0B254E]'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>رفع صورة</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('url')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold cursor-pointer transition-colors ${
            tab === 'url' ? 'bg-[#0B254E] text-white' : 'text-slate-600 hover:text-[#0B254E]'
          }`}
        >
          <Link2 className="w-3.5 h-3.5" />
          <span>رابط صورة أو فيديو</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('ai')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold cursor-pointer transition-colors ${
            tab === 'ai' ? 'bg-[#0B254E] text-white' : 'text-slate-600 hover:text-[#0B254E]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#FFB82B]" />
          <span>توليد صورة بـ Gemini</span>
        </button>
      </div>

      {tab === 'upload' && (
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#0066B3] text-[#0B254E] font-bold cursor-pointer disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5 text-[#0066B3]" />}
            <span>اختر صورة من جهازك</span>
          </button>
          <span className="text-[11px] text-slate-500">
            PNG / JPG / WebP — تُضغط تلقائياً للحفظ السريع في قاعدة البيانات.
          </span>
        </div>
      )}

      {tab === 'url' && (
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={urlType}
              onChange={(e) => setUrlType(e.target.value as MediaType)}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
            >
              <option value="image">صورة</option>
              <option value="video">فيديو (YouTube / Vimeo / MP4)</option>
            </select>
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={
                urlType === 'video'
                  ? 'https://www.youtube.com/watch?v=... أو رابط MP4'
                  : 'https://example.com/campaign.jpg'
              }
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white"
              dir="ltr"
            />
            <button
              type="button"
              onClick={handleApplyUrl}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0066B3] hover:bg-[#0B254E] text-white font-bold cursor-pointer"
            >
              {urlType === 'video' ? <Video className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
              <span>إرفاق</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            يمكنك لصق رابط صورة مباشرة أو رابط فيديو YouTube أو Vimeo أو ملف MP4.
          </p>
        </div>
      )}

      {tab === 'ai' && (
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder={
                defaultPrompt
                  ? `الافتراضي: ${defaultPrompt}`
                  : 'صف المشهد المطلوب لحملتك الإعلامية...'
              }
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white"
            />
            <select
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value as typeof aspectRatio)}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono"
            >
              <option value="16:9">16:9</option>
              <option value="1:1">1:1</option>
              <option value="4:3">4:3</option>
              <option value="9:16">9:16</option>
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGenerateImage()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white font-bold cursor-pointer disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FFB82B]" /> : <Sparkles className="w-3.5 h-3.5 text-[#FFB82B]" />}
              <span>توليد</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            يُنتج صورة مبدئية متناغمة مع هوية بوصلة عبر Gemini (`gemini-3.1-flash-lite-image`) وتُراجع قبل النشر.
          </p>
        </div>
      )}

      {hasMedia && (
        <div className="space-y-2 pt-2 border-t border-slate-200">
          <MediaPreview
            mediaUrl={value.mediaUrl}
            mediaType={value.mediaType}
            mediaCaption={value.mediaCaption}
            compact
          />
          <input
            type="text"
            value={value.mediaCaption}
            onChange={(e) => onChange({ ...value, mediaCaption: e.target.value.slice(0, 300) })}
            placeholder="وصف أو تعليق توضيحي للمرفق (اختياري)..."
            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
          />
        </div>
      )}
    </div>
  );
}
