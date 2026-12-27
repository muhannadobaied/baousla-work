import React from 'react';
import Shell from '@/components/layout/Shell';

export const metadata = {
  title: 'بوصلة — لوحة العمل الذكية للعلاقات العامة',
  description: 'مساحة العمل التشغيلية لمنصة بوصلة: المحتوى، البيانات الصحفية، الرادار الإعلامي، الأزمات، الفعاليات، والإدارة والصلاحيات.',
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
