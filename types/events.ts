export interface EventAgendaItem {
  time: string;
  topic: string;
  speaker: string;
}

export interface EventSpeaker {
  id: string;
  name: string;
  role: string;
  topic: string;
  avatar?: string;
}

export interface EventGuest {
  id: string;
  name: string;
  organization: string;
  type: 'صحافة' | 'ضيف شرف' | 'متحدث';
  status: 'أُرسلت' | 'قُبلت' | 'اعتذرت' | 'حضرت';
}

export interface EventAttendee {
  id: string;
  name: string;
  code: string;
  checkInTime: string;
}

export interface EventReport {
  summary: string;
  reach: string;
  sentiment: string;
  highlightPoints: string[];
  improvementSuggestions: string[];
}

export interface EventItem {
  id: string;
  title: string;
  type: 'مؤتمر صحفي' | 'ندوة افتراضية' | 'لقاء إعلامي' | 'حفل إطلاق' | 'منتدى سنوي';
  date: string;
  time: string;
  location: string;
  isVirtual: boolean;
  status: 'تخطيط' | 'دعوات' | 'مفتوحة' | 'منتهية' | 'قادم' | 'جاري الآن' | 'ملغى';
  attendeesCount: number;
  capacity: number;
  journalistsInvited: number;
  description: string;
  agenda: EventAgendaItem[];
  speakers?: EventSpeaker[];
  guests?: EventGuest[];
  attendees?: EventAttendee[];
  report?: EventReport;
}
