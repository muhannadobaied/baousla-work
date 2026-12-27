export interface JournalistInteraction {
  id: string;
  type: 'اتصال هاتفي' | 'اجتماع حضوري' | 'إرسال بيان' | 'بريد إلكتروني' | 'دعوة مؤتمر';
  summary: string;
  date: string;
  result: string;
}

export interface Journalist {
  id: string;
  name: string;
  avatarInitials: string;
  mediaOutlet: string;
  role: string;
  email: string;
  phone: string;
  specialization: string[];
  writingTone: string;
  responseTime: string;
  responseSpeedCategory: 'سريع' | 'متوسط' | 'بطيء';
  activePlatforms: string[];
  publishingRate: string;
  collaborationCount: number;
  relationshipScore: number; // 1 to 10
  status: 'نشط' | 'قيد التواصل' | 'غير نشط';
  notes: string;
  lastContactDate: string;
  interactions: JournalistInteraction[];
}

export interface SmartRecommendationResult {
  journalist: Journalist;
  matchScore: number; // percentage e.g. 92
  matchReason: string;
}
