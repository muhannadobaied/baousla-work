'use client';

import React from 'react';
import { ExternalLink, Video } from 'lucide-react';

export type MediaType = 'image' | 'video';

export function isSafeMediaUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    /^https?:\/\//i.test(trimmed) ||
    /^data:image\/(png|jpeg|webp);base64,/i.test(trimmed)
  );
}

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = u.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (u.pathname.startsWith('/embed/')) return url;
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith('/shorts/')) {
        const id = u.pathname.split('/shorts/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

function getVimeoEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'vimeo.com') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

function isDirectVideoFile(url: string): boolean {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);
}

interface MediaPreviewProps {
  mediaUrl?: string;
  mediaType?: MediaType;
  mediaCaption?: string;
  compact?: boolean;
}

export default function MediaPreview({
  mediaUrl,
  mediaType = 'image',
  mediaCaption,
  compact = false,
}: MediaPreviewProps) {
  if (!mediaUrl || !isSafeMediaUrl(mediaUrl)) return null;

  const isVideo =
    mediaType === 'video' ||
    Boolean(getYouTubeEmbedUrl(mediaUrl)) ||
    Boolean(getVimeoEmbedUrl(mediaUrl)) ||
    isDirectVideoFile(mediaUrl);

  const ytEmbed = isVideo && /^https?:\/\//i.test(mediaUrl) ? getYouTubeEmbedUrl(mediaUrl) : null;
  const vimeoEmbed = isVideo && /^https?:\/\//i.test(mediaUrl) ? getVimeoEmbedUrl(mediaUrl) : null;

  return (
    <figure className="rounded-xl overflow-hidden border border-slate-200 bg-[#F5F8FC]">
      {isVideo ? (
        ytEmbed || vimeoEmbed ? (
          <div className="aspect-video w-full bg-[#0B254E]">
            <iframe
              src={ytEmbed || vimeoEmbed || ''}
              title={mediaCaption || 'معاينة الفيديو'}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : isDirectVideoFile(mediaUrl) ? (
          <video
            src={mediaUrl}
            controls
            preload="metadata"
            className={`w-full bg-[#0B254E] ${compact ? 'max-h-56' : 'max-h-80'}`}
          />
        ) : (
          <a
            href={mediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 px-4 py-3.5 text-xs text-[#0B254E] hover:bg-slate-100 transition-colors"
          >
            <span className="inline-flex items-center gap-2 font-semibold truncate">
              <Video className="w-4 h-4 text-[#0066B3] shrink-0" />
              <span className="truncate">{mediaCaption || mediaUrl}</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          </a>
        )
      ) : (
        <div className={`w-full bg-slate-100 ${compact ? 'max-h-56' : 'max-h-96'} overflow-hidden`}>
          <img
            src={mediaUrl}
            alt={mediaCaption || 'مرفق مرئي'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {mediaCaption && (
        <figcaption className="px-3.5 py-2 text-[11px] text-slate-600 border-t border-slate-200 bg-white">
          {mediaCaption}
        </figcaption>
      )}
    </figure>
  );
}
