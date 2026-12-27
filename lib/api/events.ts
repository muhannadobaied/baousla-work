import { apiGet, apiPost, apiPut } from './client';
import { mockEvents, mockEventReport, mockGuests, mockAttendees, mockSpeakers } from '../mock-data/events';
import { EventItem, EventGuest, EventAttendee, EventReport } from '@/types/events';

let localEvents = [...mockEvents];

export async function getEvents(): Promise<EventItem[]> {
  return apiGet(() => localEvents);
}

export async function getEventById(id: string): Promise<EventItem | null> {
  return apiGet(() => {
    return localEvents.find((e) => e.id === id) || localEvents[0] || null;
  });
}

export async function createEvent(eventData: Partial<EventItem>): Promise<EventItem> {
  return apiPost(() => {
    const newEvt: EventItem = {
      id: `evt-${Date.now()}`,
      title: eventData.title || 'فعالية جديدة',
      type: eventData.type || 'مؤتمر صحفي',
      date: eventData.date || new Date().toISOString().split('T')[0],
      time: eventData.time || '10:00 صباحاً - 01:00 ظهراً',
      location: eventData.location || 'المقر الرئيسي للمؤسسة',
      isVirtual: eventData.isVirtual || false,
      status: 'تخطيط',
      attendeesCount: 0,
      capacity: eventData.capacity || 200,
      journalistsInvited: eventData.journalistsInvited || 30,
      description: eventData.description || 'فعالية إعلامية تنظيمية تجمع بين قادة الرأي والمهتمين.',
      agenda: eventData.agenda || [
        { time: '10:00 AM', topic: 'الافتتاح والتسجيل', speaker: 'منظم الفعالية' },
        { time: '11:00 AM', topic: 'الجلسة الرئيسية', speaker: 'المتحدث الرسمي' },
      ],
      speakers: mockSpeakers,
      guests: mockGuests,
      attendees: mockAttendees,
      report: mockEventReport,
    };
    localEvents = [newEvt, ...localEvents];
    return newEvt;
  });
}

export async function sendInvitations(eventId: string): Promise<EventGuest[]> {
  return apiPost(() => {
    const evt = localEvents.find((e) => e.id === eventId);
    if (evt && evt.guests) {
      evt.guests = evt.guests.map((g) => ({ ...g, status: 'أُرسلت' }));
      evt.status = 'دعوات';
      return evt.guests;
    }
    return mockGuests;
  });
}

export async function sendReminders(eventId: string): Promise<boolean> {
  return apiPost(() => true);
}

export async function checkInAttendee(eventId: string, code: string): Promise<EventAttendee> {
  return apiPost(() => {
    const evt = localEvents.find((e) => e.id === eventId);
    const timeNow = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    const formattedCode = code.trim().toUpperCase();

    // Find if guest exists or create new attendee entry
    const matchingGuest = evt?.guests?.find(
      (g) => g.id.toLowerCase() === formattedCode.toLowerCase() || g.name.includes(code)
    );

    const newAttendee: EventAttendee = {
      id: `att-${Date.now()}`,
      name: matchingGuest ? matchingGuest.name : `ضيف محقق (${formattedCode})`,
      code: formattedCode,
      checkInTime: timeNow,
    };

    if (evt) {
      if (!evt.attendees) evt.attendees = [];
      evt.attendees.push(newAttendee);
      evt.attendeesCount = (evt.attendeesCount || 0) + 1;

      if (matchingGuest) {
        matchingGuest.status = 'حضرت';
      }
    }

    return newAttendee;
  });
}

export async function generatePostEventReport(eventId: string): Promise<EventReport> {
  return apiPost(() => {
    const evt = localEvents.find((e) => e.id === eventId);
    const report: EventReport = {
      summary: `تقرير التقييم الشامل لفعالية "${evt?.title || 'الفعالية'}": حققت الفعالية صدى إعلامياً واسع النطاق مع مشاركة قادة الصحافة والمؤثرين، ووصول ممتاز عبر القنوات الرقمية والتلفزيونية.`,
      reach: '1.8M',
      sentiment: '82%',
      highlightPoints: [
        'تغطية إعلامية مكثفة من 24 قناة وصحيفة كبرى.',
        'تفاعل مرتفع عبر وسم الفعالية بزيادة 140% عن الدورة السابقة.',
        'حضور قيادات إعلامية بارزة ورؤساء تحرير الصحف الرئيسية.',
        'تقديم 3 أوراق عمل نوعية حظيت باهتمام واسع.',
      ],
      improvementSuggestions: [
        'تزويد الصحفيين بالملف الصحفي الرقمي قبل بدء المؤتمر بـ 24 ساعة.',
        'توسيع منطقة المقابلات الصحفية المباشرة (Press Zone) لتجنب الازدحام.',
        'توفير ترجمة فورية متزامنة في البث المباشر الرقمي.',
      ],
    };
    if (evt) {
      evt.report = report;
      evt.status = 'منتهية';
    }
    return report;
  });
}
