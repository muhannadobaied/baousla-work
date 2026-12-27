import { apiGet, apiPost } from './client';
import { mockTickets } from '../mock-data/tickets';
import { CustomerTicket, TicketMessage, TicketPriority, TicketStatus } from '@/types/tickets';

let localTickets = [...mockTickets];

export async function getTickets(): Promise<CustomerTicket[]> {
  return apiGet(() => [...localTickets]);
}

export async function createTicket(
  data: Partial<CustomerTicket>
): Promise<CustomerTicket> {
  return apiPost(() => {
    const num = localTickets.length + 11;
    const newTkt: CustomerTicket = {
      id: `tkt-${Date.now()}`,
      ticketNumber: `TKT-2026-0${num}`,
      subject: data.subject || 'استفسار جديد',
      customerName: data.customerName || 'عبدالله المفلح',
      customerOrg: data.customerOrg || 'جهة إعلامية',
      channel: data.channel || 'البريد',
      department: data.department || 'خدمة العملاء',
      priority: data.priority || 'متوسطة',
      status: 'جديدة',
      slaFormatted: 'متبقي 04:00',
      slaStatus: 'green',
      createdAt: 'الآن',
      lastUpdated: 'الآن',
      assignedTo: data.assignedTo || 'سارة الشمري',
      description: data.description || 'لا يوجد وصف تفصيلي.',
      aiClassification: {
        category: data.subject?.includes('شكوى') ? 'شكوى إعلامية' : 'استفسار صحفي',
        department: data.department || 'خدمة العملاء',
        priority: data.priority || 'متوسطة',
        reason: 'تم تحليل نص التذكرة تلقائياً بواسطة المساعد الذكي وصياغة التصنيف الفوري.',
        summary: data.description || 'طلب أو استفسار جديد مستلم حديثاً.',
      },
      aiReply: {
        text: `أهلاً ${data.customerName || 'أستاذنا الكريم'}، نود إحاطتكم بأنه تم استلام تذكرتكم رقم TKT-2026-0${num} وتوجيهها للقسم المختص للتنفيذ الفوري، وسنزودكم بالرد النهائي خلال ساعتين.`,
        solution: 'متابعة الطلب مع الفريق الميداني وتأكيد الحل.',
      },
      messages: [
        {
          id: `m-${Date.now()}`,
          sender: 'عميل',
          senderName: data.customerName || 'العميل',
          text: data.description || data.subject || 'استفسار جديد',
          timestamp: 'الآن',
        },
      ],
    };
    localTickets = [newTkt, ...localTickets];
    return newTkt;
  });
}

export async function addMessageToTicket(
  ticketId: string,
  text: string,
  senderName: string = 'الموظف المسؤول'
): Promise<CustomerTicket> {
  return apiPost(() => {
    const ticket = localTickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error('التذكرة غير موجودة');

    const newMsg: TicketMessage = {
      id: `m-${Date.now()}`,
      sender: 'موظف',
      senderName,
      text,
      timestamp: 'الآن',
    };

    ticket.messages.push(newMsg);
    ticket.lastUpdated = 'الآن';
    if (ticket.status === 'جديدة') {
      ticket.status = 'قيد التنفيذ';
    }
    return { ...ticket };
  });
}

export async function updateTicketStatus(
  ticketId: string,
  status: TicketStatus
): Promise<CustomerTicket> {
  return apiPost(() => {
    const ticket = localTickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error('التذكرة غير موجودة');

    ticket.status = status;
    ticket.lastUpdated = 'الآن';
    return { ...ticket };
  });
}

export async function updateTicketPriority(
  ticketId: string,
  priority: TicketPriority
): Promise<CustomerTicket> {
  return apiPost(() => {
    const ticket = localTickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error('التذكرة غير موجودة');

    ticket.priority = priority;
    ticket.lastUpdated = 'الآن';
    return { ...ticket };
  });
}

export async function assignTicket(
  ticketId: string,
  assignedTo: string
): Promise<CustomerTicket> {
  return apiPost(() => {
    const ticket = localTickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error('التذكرة غير موجودة');

    ticket.assignedTo = assignedTo;
    if (ticket.status === 'جديدة') {
      ticket.status = 'مخصصة';
    }
    ticket.lastUpdated = 'الآن';
    return { ...ticket };
  });
}

export async function regenerateAiReply(ticketId: string): Promise<CustomerTicket> {
  return apiPost(() => {
    const ticket = localTickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error('التذكرة غير موجودة');

    ticket.aiReply = {
      text: `سعادة ${ticket.customerName} المحترم، تحية طيبة من مركز الخدمة الصحفية والإعلامية. نود أن نؤكد لكم إيلاء موضوعكم (${ticket.subject}) أقصى درجات الاهتمام وتخصيص فريق عمل متخصص لمعالجته بالكامل وتزويدكم بالتحديث التفصيلي اليوم.`,
      solution: 'إصدار تصريح رسمي وتوفير المرفقات التوضيحية المطلوبة.',
    };
    return { ...ticket };
  });
}
