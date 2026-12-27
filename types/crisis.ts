export type CrisisSeverity = 'عالية' | 'متوسطة' | 'منخفضة' | 'طفيف' | 'خطير' | 'كارثي';
export type CrisisStatus = 'مكتشفة' | 'نشطة' | 'محلولة' | 'تحت السيطرة' | 'مغلق';
export type CrisisType =
  | 'تسريب بيانات'
  | 'شائعة منتج'
  | 'تغريدة خاطئة'
  | 'خلل تقني'
  | 'انقطاع خدمة'
  | 'شكوى عملاء'
  | 'كارثة طبيعية';

export interface ActionStep {
  id: string;
  task: string;
  assignee: string;
  isCompleted: boolean;
  deadline: string;
}

export interface WarRoomTeamMember {
  id: string;
  name: string;
  role: 'قائد الأزمة' | 'متحدث رسمي' | 'مستشار قانوني' | 'مدير إعلام اجتماعي' | 'محلل بيانات' | 'علاقات عامة' | 'مدير النشر' | 'مسؤول التنسيق';
  isOnline: boolean;
  avatar?: string;
}

export interface WarRoomTask {
  id: string;
  text: string;
  assignee: string;
  status: 'قيد التنفيذ' | 'تم';
}

export interface AIMessageDraft {
  id: string;
  type: 'بيان رسمي' | 'رد منصة' | 'أسئلة الإعلام (Q&A)';
  text: string;
  status: 'مسودة' | 'معتمدة' | 'منشورة';
  approvedAt?: string;
}

export interface CrisisTimelineEvent {
  id: string;
  time: string;
  title: string;
  description: string;
  color?: string;
}

export interface WarRoomSummary {
  waveMentions: string;
  affectedPlatforms: number;
  sentimentChange: string;
}

export interface CrisisDrill {
  id: string;
  title: string;
  scenario: string;
  type: 'عيب منتج' | 'تغريدة خاطئة' | 'كارثة';
  status: 'مجدول' | 'مكتمل';
  surpriseInject: string;
  score?: number;
  feedback?: string[];
  resultReport?: string;
}

export interface CrisisIncident {
  id: string;
  title: string;
  type?: CrisisType;
  severity: CrisisSeverity;
  status: CrisisStatus;
  duration?: string;
  description: string;
  triggerSource: string;
  detectedAt: string;
  assignedTeam: string;
  riskScore: number;
  holdingStatement: string;
  actionSteps: ActionStep[];
  affectedChannels: string[];
  timeline?: CrisisTimelineEvent[];
  team?: WarRoomTeamMember[];
  tasks?: WarRoomTask[];
  aiMessages?: AIMessageDraft[];
  summary?: WarRoomSummary;
}
