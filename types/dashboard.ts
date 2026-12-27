export interface MetricCard {
  title: string;
  value: string | number;
  change: string;
  isPositive: boolean;
  iconName: string;
}

export interface MorningBriefItem {
  id: string;
  type: 'urgent' | 'important' | 'positive' | 'today' | 'suggestion';
  title: string;
  detail: string;
  actionText?: string;
  actionUrl?: string;
  badgeColor: string;
  icon: string;
}

export interface MorningBriefSet {
  version: number;
  date: string;
  items: MorningBriefItem[];
}

export interface SentimentTrendPoint {
  date: string;
  positive: number;
  neutral: number;
  negative: number;
}

export interface NewsSummaryItem {
  id: string;
  source: string;
  title: string;
  sentiment: 'إيجابي' | 'محايد' | 'سلبي';
  publishedAt: string;
  impactScore: number;
}

export interface TodayScheduleItem {
  id: string;
  time: string;
  title: string;
  type: 'اجتماع' | 'مقابلة إعلامية' | 'مؤتمر صحفي' | 'إطلاق حفل';
  location: string;
}

export interface ReputationHealth {
  score: number; // e.g. 87
  positivePercentage: number; // e.g. 65
  neutralPercentage: number; // e.g. 22
  negativePercentage: number; // e.g. 13
}

export interface DashboardSummary {
  metrics: MetricCard[];
  morningBriefs: MorningBriefSet[];
  reputationHealth: ReputationHealth;
  sentimentTrends: SentimentTrendPoint[];
  latestNews: NewsSummaryItem[];
  todaySchedule: TodayScheduleItem[];
}
