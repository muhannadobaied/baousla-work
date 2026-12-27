export type SentimentType = 'إيجابي' | 'محايد' | 'سلبي';
export type ChannelSource = 'صحافة محلية' | 'تلفزيون' | 'شبكات تواصل' | 'وكالات أنباء' | 'مدونات';

export interface AIAnalysis {
  sentiment: SentimentType;
  confidence: number;
  reason: string;
  summary: string;
  keywords: string[];
}

export interface MentionItem {
  id: string;
  sourceName: string;
  title: string;
  snippet: string;
  url: string;
  publishedAt: string;
  sentiment: SentimentType;
  sourceType: ChannelSource;
  confidence: number;
  impact: 'مرتفع' | 'متوسط' | 'منخفض';
  fullText: string;
  aiAnalysis: AIAnalysis;
}

export interface TrendingTopic {
  id: string;
  name: string;
  mentionCount: number;
  trend: 'up' | 'down' | 'neutral';
  positivePercent: number;
  neutralPercent: number;
  negativePercent: number;
  aiSummary: string;
  recentMentions: MentionItem[];
}

export interface RadarAlert {
  id: string;
  type: 'ارتفاع حاد' | 'انحراف مشاعر' | 'أزمة محتملة' | 'تغطية غير دقيقة';
  severity: 'مرتفع' | 'متوسط' | 'حرج';
  description: string;
  time: string;
  resolved: boolean;
}

export interface RadarStats {
  reputationScore: number;
  totalMentions: number;
  mentionsGrowth: string;
  sentimentSplit: {
    positive: number;
    neutral: number;
    negative: number;
  };
  activeAlertsCount: number;
}

export interface SentimentDataPoint {
  date: string;
  positive: number;
  negative: number;
  neutral: number;
}
