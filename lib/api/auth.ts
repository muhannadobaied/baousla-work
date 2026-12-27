import { apiPost, apiGet } from './client';
import { mockCurrentUser } from '../mock-data/auth';
import { LoginCredentials, RegisterCredentials, UserType } from '@/types/auth';

export async function loginUser(credentials: LoginCredentials): Promise<{ user: UserType; token: string }> {
  return apiPost(() => {
    if (!credentials.email || !credentials.password) {
      throw new Error('الرجاء إدخال البريد الإلكتروني وكلمة المرور');
    }
    return {
      user: {
        ...mockCurrentUser,
        email: credentials.email,
      },
      token: 'mock-jwt-token-sara-2026',
    };
  });
}

export async function registerOrganization(data: RegisterCredentials): Promise<{ user: UserType; token: string }> {
  return apiPost(() => {
    return {
      user: {
        ...mockCurrentUser,
        name: data.fullName,
        email: data.email,
        organization: data.orgName,
        organizationType: data.orgType,
      },
      token: 'mock-jwt-token-new-org-2026',
    };
  });
}

export async function verify2FACode(code: string): Promise<boolean> {
  return apiPost(() => {
    return code.length === 6;
  });
}

export async function getCurrentUser(): Promise<UserType> {
  return apiGet(() => mockCurrentUser);
}
