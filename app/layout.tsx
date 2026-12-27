import type { Metadata } from 'next';
import { Cairo, Tajawal, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/components/ui/Toast';
import { FirebaseProvider } from '@/components/providers/FirebaseProvider';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import BouslaAssistant from '@/components/ai/BouslaAssistant';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-cairo-next',
});

const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700'],
  variable: '--font-tajawal-next',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
});

export const metadata: Metadata = {
  title: 'بوصلة (BOUSLA) — منصة العلاقات العامة الذكية',
  description: 'منظومة بوصلة العربية للعلاقات العامة الذكية: البوابة المهنية والأكاديمية وسوق العمل، ولوحة العمل التشغيلية المدعومة بـ Gemini.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${tajawal.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#F5F8FC] text-[#0F172A] antialiased font-tajawal min-h-screen"
      >
        <ErrorBoundary>
          <ToastProvider>
            <FirebaseProvider>
              {children}
              <BouslaAssistant />
            </FirebaseProvider>
          </ToastProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
