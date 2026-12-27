export type PressStatus = 'مسودة' | 'مراجعة' | 'معتمدة' | 'مجدولة' | 'منشورة' | 'مرفوضة';

export type PressCategory = 'إعلان منتج' | 'نتائج مالية' | 'تعيين' | 'شراكة' | 'فعالية' | 'تقارير سنوية';

export interface ReviewComment {
  id: string;
  reviewerName: string;
  reviewerRole: string;
  comment: string;
  timestamp: string;
}

export interface MediaOutlet {
  id: string;
  name: string;
  type: string;
  reach: string;
  category: string;
}

export interface ImpactData {
  mentionsCount: number;
  sentimentPositive: number;
  totalReach: string;
  topPickups: { source: string; title: string; date: string }[];
}

export interface PressRelease {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  content: string;
  category: PressCategory;
  status: PressStatus;
  publishDate: string;
  owner: string;
  imageUrl?: string;
  rejectionReason?: string;
  sentCount?: number;
  openRate?: number;
  mediaPickups?: number;
  journalistsCount?: number;
  reviewComments?: ReviewComment[];
  impactData?: ImpactData;
  distributedMedia?: string[];
}
