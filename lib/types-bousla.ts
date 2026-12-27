export type UserRole =
  | 'super_admin'
  | 'professor'
  | 'quality_lead'
  | 'dept_head'
  | 'institution'
  | 'member';

export type DepartmentKey =
  | 'all'
  | 'reputation'
  | 'media'
  | 'content'
  | 'academic'
  | 'careers';

export type PortalDomain = 'professional' | 'academic' | 'careers';

export type ReviewStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'changes_requested';

export type PortalItemType =
  | 'field'
  | 'crisis_topic'
  | 'crisis_scenario'
  | 'monitoring_report'
  | 'course'
  | 'glossary'
  | 'skill'
  | 'job'
  | 'interview_q'
  | 'learning_path'
  | 'case_study';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  department: DepartmentKey;
  title?: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DepartmentRecord {
  id: string;
  code?: string;
  name: string;
  subtitle?: string;
  leadName: string;
  leadRole?: string;
  supervisorName: string;
  domain: PortalDomain;
  deliverablesSummary?: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface PortalItemRecord {
  id?: string;
  ownerId: string;
  department: Exclude<DepartmentKey, 'all'>;
  domain: PortalDomain;
  itemType: PortalItemType;
  title: string;
  summary?: string;
  body: string;
  references?: string;
  authorName: string;
  status: ReviewStatus;
  reviewNote?: string;
  reviewedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TemplateSubmissionRecord {
  id?: string;
  ownerId: string;
  authorName: string;
  templateNumber: number;
  templateTitle: string;
  campaignName: string;
  inputsSummary?: string;
  aiDraft?: string;
  finalContent: string;
  aiGenerated: boolean;
  status: ReviewStatus;
  reviewNote?: string;
  reviewedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'مدير النظام',
  professor: 'الدكتور المشرف',
  quality_lead: 'منسقة الجودة والتوحيد',
  dept_head: 'رئيسة دائرة (طالبة)',
  institution: 'حساب مؤسسة',
  member: 'عضو / طالب',
};

export const DEPARTMENT_LABELS: Record<DepartmentKey, string> = {
  all: 'جميع الدوائر',
  reputation: 'دائرة السمعة والأزمات والتخطيط',
  media: 'دائرة الإعلام والجمهور',
  content: 'دائرة المحتوى والحملات والفعاليات',
  academic: 'الإدارة الأكاديمية',
  careers: 'إدارة سوق العمل',
};

export const STATUS_LABELS: Record<ReviewStatus, string> = {
  draft: 'مسودة',
  pending_review: 'بانتظار المراجعة',
  approved: 'معتمد ومنشور',
  changes_requested: 'مطلوب تعديل',
};
