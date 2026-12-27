'use client';

import React, { useState } from 'react';
import { LogIn, Loader2, ShieldCheck } from 'lucide-react';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';

interface WorkspaceAuthGateProps {
  title?: string;
  description?: string;
}

export default function WorkspaceAuthGate({
  title = 'سجّل دخولك للوصول إلى مساحة العمل',
  description = 'يتم حفظ جميع العمليات والمسودات والتعديلات مباشرة في قاعدة بيانات بوصلة لحماية خصوصية الفريق وتطبيق الصلاحيات.',
}: WorkspaceAuthGateProps) {
  const { signInWithGoogle } = useFirebase();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
      showToast('تم تسجيل الدخول بنجاح', 'success');
    } catch {
      showToast('تعذّر إتمام تسجيل الدخول عبر Google', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-8 md:p-12 text-center max-w-lg mx-auto my-8">
      <div className="w-12 h-12 rounded-xl bg-[#0B254E]/8 text-[#0066B3] flex items-center justify-center mx-auto mb-4">
        <ShieldCheck className="w-6 h-6" />
      </div>
      <h2 className="font-cairo font-extrabold text-xl text-[#0B254E] mb-2">{title}</h2>
      <p className="text-sm text-slate-600 leading-relaxed mb-6">{description}</p>
      <button
        onClick={handleLogin}
        disabled={loading}
        className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-[#0B254E] hover:bg-[#0066B3] text-white font-cairo font-bold text-sm transition-colors disabled:opacity-60"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin text-[#FFB82B]" /> : <LogIn className="w-4 h-4" />}
        <span>الدخول بحساب Google</span>
      </button>
    </div>
  );
}
