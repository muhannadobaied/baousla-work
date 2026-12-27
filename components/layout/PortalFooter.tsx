import React from 'react';
import Link from 'next/link';
import Logo from './Logo';

export default function PortalFooter() {
  return (
    <footer className="bg-[#0B254E] text-slate-300 border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <Logo variant="dark" size="medium" href="/" />
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              منصة العلاقات العامة الذكية باللغة العربية — تجمع بين البوابة المعرفية (المهنية، الأكاديمية، وسوق العمل) ولوحة العمل التشغيلية المدعومة بـ Gemini، مع بقاء القرار والمراجعة النهائية للإنسان دائماً.
            </p>
            <p className="text-xs text-slate-400">
              قسم العلاقات العامة · كلية العلوم الإنسانية والاجتماعية · جامعة العلوم والتكنولوجيا · إشراف د. يوسف سلمان
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white mb-4 font-cairo">البوابة العامة</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/professional" className="hover:text-[#FFB82B] transition-colors">المجال المهني</Link></li>
              <li><Link href="/academic" className="hover:text-[#FFB82B] transition-colors">المجال الأكاديمي</Link></li>
              <li><Link href="/careers" className="hover:text-[#FFB82B] transition-colors">مجال سوق العمل</Link></li>
              <li><Link href="/roadmap" className="hover:text-[#FFB82B] transition-colors">خارطة الطريق</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white mb-4 font-cairo">لوحة العمل والإدارة</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/dashboard" className="hover:text-[#FFB82B] transition-colors">لوحة القيادة</Link></li>
              <li><Link href="/content" className="hover:text-[#FFB82B] transition-colors">استوديو المحتوى والقوالب</Link></li>
              <li><Link href="/radar" className="hover:text-[#FFB82B] transition-colors">رادار الإعلام والمشاعر</Link></li>
              <li><Link href="/crisis" className="hover:text-[#FFB82B] transition-colors">مركز الأزمات</Link></li>
              <li><Link href="/admin" className="hover:text-[#FFB82B] transition-colors">الإدارة والصلاحيات</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} منصة بوصلة (BOUSLA) للعلاقات العامة الذكية — جميع الحقوق محفوظة.</p>
          <p>Guiding your next step · حلول ذكية · قرارات أفضل · مستقبل أعظم</p>
        </div>
      </div>
    </footer>
  );
}
