export type TicketChannel = 'البريد' | 'واتساب' | 'الموقع' | 'تويتر';
export type TicketPriority = 'منخفضة' | 'متوسطة' | 'عالية' | 'عاجلة جداً';
export type TicketStatus = 'جديدة' | 'مخصصة' | 'قيد التنفيذ' | 'محلولة' | 'مغلقة';
export type TicketDepartment = 'خدمة العملاء' | 'العلاقات الإعلامية' | 'الدعم الفني' | 'الشؤون القانونية' | 'الإدارة العليا';

export interface TicketMessage {
  id: string;
  sender: 'عميل' | 'موظف' | 'نظام';
  senderName: string;
  text: string;
  timestamp: string;
}

export interface AiClassification {
  category: string;
  department: TicketDepartment;
  priority: TicketPriority;
  reason: string;
  summary: string;
}

export interface AiReply {
  text: string;
  solution: string;
}

export interface CustomerTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  customerName: string;
  customerOrg: string;
  channel: TicketChannel;
  department: TicketDepartment;
  priority: TicketPriority;
  status: TicketStatus;
  slaFormatted: string;
  slaStatus: 'green' | 'amber' | 'red';
  createdAt: string;
  lastUpdated: string;
  assignedTo: string;
  description: string;
  aiClassification: AiClassification;
  aiReply: AiReply;
  messages: TicketMessage[];
}
