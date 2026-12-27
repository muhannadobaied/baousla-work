import { apiGet, apiPost, apiPut } from './client';
import { mockCrisisIncidents, mockDrills } from '../mock-data/crisis';
import { CrisisIncident, CrisisDrill, WarRoomTask, AIMessageDraft } from '@/types/crisis';

let localCrises = [...mockCrisisIncidents];
let localDrills = [...mockDrills];

export async function getCrisisIncidents(): Promise<CrisisIncident[]> {
  return apiGet(() => localCrises);
}

export async function getCrisisById(id: string): Promise<CrisisIncident | null> {
  return apiGet(() => {
    return localCrises.find((c) => c.id === id) || localCrises[0] || null;
  });
}

export async function createCrisisIncident(incident: Partial<CrisisIncident>): Promise<CrisisIncident> {
  return apiPost(() => {
    const newCrisis: CrisisIncident = {
      id: `crs-${Date.now()}`,
      title: incident.title || 'أزمة إعلامية جديدة',
      type: incident.type || 'تسريب بيانات',
      severity: incident.severity || 'متوسطة',
      status: 'نشطة',
      duration: 'منذ أقل من ساعة',
      description: incident.description || 'لم يتم إضافة وصف مفصل بعد.',
      triggerSource: 'إدخال يدوي - مركز الأزمات',
      detectedAt: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
      assignedTeam: 'فريق الاستجابة السريعة (غرفة الحرب)',
      riskScore: incident.severity === 'عالية' || incident.severity === 'كارثي' ? 85 : incident.severity === 'متوسطة' || incident.severity === 'خطير' ? 60 : 30,
      holdingStatement: incident.holdingStatement || 'تؤكد المنظومة متابعة التطورات وإحاطة وسائل الإعلام بالحقائق أولاً بأول.',
      affectedChannels: ['المنصات الرسمية', 'وسائل الإعلام'],
      actionSteps: [
        { id: `st-${Date.now()}-1`, task: 'تفعيل غرفة الحرب وتحديد المهام', assignee: 'قائد الأزمة', isCompleted: true, deadline: 'فوراً' },
        { id: `st-${Date.now()}-2`, task: 'صياغة ونشر التوضيح الأول', assignee: 'فريق الاتصال', isCompleted: false, deadline: 'خلال ساعة' },
      ],
      timeline: localCrises[0]?.timeline || [],
      team: localCrises[0]?.team || [],
      tasks: localCrises[0]?.tasks || [],
      aiMessages: localCrises[0]?.aiMessages || [],
      summary: localCrises[0]?.summary || { waveMentions: '5,200 ذكر', affectedPlatforms: 2, sentimentChange: '-25%' },
    };
    localCrises = [newCrisis, ...localCrises];
    return newCrisis;
  });
}

export async function resolveCrisis(crisisId: string): Promise<CrisisIncident> {
  return apiPut(() => {
    const idx = localCrises.findIndex((c) => c.id === crisisId);
    if (idx !== -1) {
      localCrises[idx] = {
        ...localCrises[idx],
        status: 'محلولة',
        riskScore: 10,
      };
      return localCrises[idx];
    }
    return localCrises[0];
  });
}

export async function toggleTaskStatus(crisisId: string, taskId: string): Promise<CrisisIncident> {
  return apiPut(() => {
    const crisis = localCrises.find((c) => c.id === crisisId);
    if (crisis && crisis.tasks) {
      crisis.tasks = crisis.tasks.map((t) =>
        t.id === taskId ? { ...t, status: t.status === 'تم' ? 'قيد التنفيذ' : 'تم' } : t
      );
    }
    return crisis || localCrises[0];
  });
}

export async function addWarRoomTask(crisisId: string, text: string, assignee: string): Promise<WarRoomTask> {
  return apiPost(() => {
    const newTask: WarRoomTask = {
      id: `tk-${Date.now()}`,
      text,
      assignee: assignee || 'فريق الاتصال',
      status: 'قيد التنفيذ',
    };
    const crisis = localCrises.find((c) => c.id === crisisId);
    if (crisis) {
      if (!crisis.tasks) crisis.tasks = [];
      crisis.tasks.push(newTask);
    }
    return newTask;
  });
}

export async function approveAIMessage(crisisId: string, messageId: string): Promise<AIMessageDraft | null> {
  return apiPut(() => {
    const crisis = localCrises.find((c) => c.id === crisisId);
    if (crisis && crisis.aiMessages) {
      const msg = crisis.aiMessages.find((m) => m.id === messageId);
      if (msg) {
        msg.status = 'معتمدة';
        msg.approvedAt = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
        return msg;
      }
    }
    return null;
  });
}

export async function generateNewAIDrafts(crisisId: string): Promise<AIMessageDraft[]> {
  return apiPost(() => {
    const crisis = localCrises.find((c) => c.id === crisisId);
    const timeStr = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    const newDrafts: AIMessageDraft[] = [
      {
        id: `msg-${Date.now()}-1`,
        type: 'بيان رسمي',
        text: `تحديث رسمـي (${timeStr}): تؤكد المنظومة بعد الفحوصات الجنائية المتقدمة أن الأنظمة التشغيلية تعمل بأمان تام، مع استمرار فرق الطوارئ في معالجة التداعيات بالتنسيق مع الجهات المختصة.`,
        status: 'مسودة',
      },
      {
        id: `msg-${Date.now()}-2`,
        type: 'رد منصة',
        text: 'نشكر تواصلكم. نحيطكم علماً بأن المنظومة مستقرة والخدمات متاحة دون انقطاع، ونحث الجميع على متابعة البيانات الرسمية.',
        status: 'مسودة',
      },
      {
        id: `msg-${Date.now()}-3`,
        type: 'أسئلة الإعلام (Q&A)',
        text: 'س: ما هي الخطوات الوقائية المتخذة لمنع تكرار الأزمة؟\nج: تم تفعيل تشفير ثلاثي وتحديث بروتوكولات جدار الحماية وتكثيف الفحص الدورى.',
        status: 'مسودة',
      },
    ];
    if (crisis) {
      crisis.aiMessages = [...newDrafts, ...(crisis.aiMessages || [])];
    }
    return newDrafts;
  });
}

export async function getDrills(): Promise<CrisisDrill[]> {
  return apiGet(() => localDrills);
}

export async function runDrillSimulation(drillId: string, userResponse: string): Promise<CrisisDrill> {
  return apiPost(() => {
    const idx = localDrills.findIndex((d) => d.id === drillId);
    if (idx !== -1) {
      localDrills[idx] = {
        ...localDrills[idx],
        status: 'مكتمل',
        score: 82,
        feedback: [
          'استجابة واضحة ومتوازنة تراعي معايير الشفافية وسرعة الرد.',
          'يُنصح بالتنسيق المسبق مع المستشار القانوني لضمان الدقة الحرفية.',
          'الرد أظهر تحكماً ممتازاً في احتواء حالة الهلع.',
        ],
        resultReport: `النتيجة النهائية: 82% (ناجح). تم تقييم الرد: "${userResponse}" بنجاح ضمن معايير إدارة الأزمات.`,
      };
      return localDrills[idx];
    }
    return localDrills[0];
  });
}
