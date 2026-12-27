export interface MonthlyTrend {
  month: string;
  pressReleases: number;
  mediaReach: number;
  positiveSentiment: number;
  negativeSentiment: number;
}

export interface MediaShareItem {
  name: string;
  share: number;
  color: string;
}

export interface DepartmentTicketStat {
  department: string;
  count: number;
}

export interface InsightItem {
  id: string;
  title: string;
  description: string;
  trend: 'up' | 'down' | 'neutral';
  impact: 'إيجابي' | 'سلبي' | 'تنبيه';
}

export interface ReportItem {
  id: string;
  title: string;
  type: 'أسبوعي' | 'شهري' | 'ربع سنوي' | 'حملات' | 'أزمات';
  status: 'جاهز' | 'قيد المعالجة';
  period: string;
  createdAt: string;
  narrative: string;
  kpis: { label: string; value: string; change: string }[];
  miniCoverage: { label: string; val: number }[];
  miniSentiment: { label: string; val: number }[];
}

export interface CampaignItem {
  id: string;
  name: string;
  goal: string;
  period: string;
  budget: string;
  status: 'نشطة' | 'مكتملة' | 'مجدولة';
  progress: number;
  reach: string;
  roiRatio: string;
  roiPercentage: string;
  objectives: string[];
}

export interface AnalyticsData {
  overviewKpis: {
    totalMentions: number;
    reputationIndex: number;
    engagementRate: string;
    pressReleasesCount: number;
    eventsCount: number;
    customerSatisfaction: number;
  };
  monthlyTrends: MonthlyTrend[];
  mediaShare: MediaShareItem[];
  departmentTickets: DepartmentTicketStat[];
  insights: InsightItem[];
  reports: ReportItem[];
  campaigns: CampaignItem[];
}
