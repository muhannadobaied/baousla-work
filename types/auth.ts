export type OrganizationType = 'وزارة' | 'شركة' | 'مستشفى' | 'جامعة' | 'وكالة' | 'منظمة';

export type PlanType = 'مجاني' | 'احترافي' | 'مؤسسي';

export interface UserType {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
  organization: string;
  organizationType: OrganizationType;
  plan: PlanType;
  is2FAEnabled: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterCredentials {
  orgName: string;
  orgType: OrganizationType;
  fullName: string;
  email: string;
  password: string;
}
