export type ContentStatus = 'مسودة' | 'جاهزة' | 'معتمدة' | 'منشور' | 'مؤرشف';
export type ContentType = 'بيان صحفي' | 'منشور إعلامي' | 'مقالة رأي' | 'خطاب رسمي' | 'رد إعلامي';
export type ContentTone = 'رسمية' | 'ودودة' | 'شبابية' | 'إلهامية';

export interface GeneratedDraftVariant {
  id: string;
  variantName: string; // e.g., 'النسخة الرسمية' | 'النسخة الودودة' | 'النسخة الموجزة'
  tone: ContentTone;
  title: string;
  excerpt: string;
  content: string;
  wordCount: number;
}

export interface ContentDraft {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  type: ContentType;
  status: ContentStatus;
  author: string;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  aiGenerated: boolean;
  tone: ContentTone;
}

export interface BrandVoiceProfile {
  primaryTone: string;
  preferredWords: string[];
  bannedWords: string[];
  styleNotes: string;
}
