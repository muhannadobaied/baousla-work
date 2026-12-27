'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'حدث خطأ غير متوقع.' };
  }

  componentDidCatch(error: Error) {
    console.error('BOUSLA ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6 bg-[#F5F8FC] text-[#0B254E]">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold font-cairo mb-2">تعذّر عرض هذا الجزء حالياً</h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              يرجى إعادة المحاولة أو تحديث الصفحة. إذا كانت الرسالة تتعلق بالصلاحيات، تأكد من تسجيل الدخول بحساب مفعّل.
            </p>
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B254E] text-white text-sm font-semibold hover:bg-[#0066B3] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
