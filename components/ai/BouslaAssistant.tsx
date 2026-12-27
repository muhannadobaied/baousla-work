'use client';

import React, { useState, useRef, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { MessageSquare, X, Send, Loader2 } from 'lucide-react';

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

const STARTER_PROMPTS = [
  'كيف أصل إلى القوالب العشرة؟',
  'ما عناصر البيان الصحفي الناجح؟',
  'لخص خطوات التعامل مع أزمة مفاجئة',
];

export default function BouslaAssistant() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'أهلاً بك في مساعد بوصلة الذكي (Gemini). اسألني عن أي قسم في المنصة أو عن صياغة البيانات الصحفية، إدارة الأزمات، المقررات الدراسية، أو الاستعداد للمقابلات.',
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;

    const nextMessages: ChatMsg[] = [...messages, { role: 'user', text: content }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages.slice(-12), pathname }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', text: data.error || 'تعذّر الاتصال بخدمة Gemini حالياً.' },
        ]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'تعذّر إرسال الطلب. يرجى التحقق من الاتصال والمحاولة مجدداً.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 left-5 z-50 no-print">
      {open ? (
        <div className="w-[340px] sm:w-[390px] h-[500px] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="bg-[#0B254E] text-white px-4 py-3.5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold font-cairo">مساعد بوصلة الذكي</h3>
              <p className="text-[11px] text-[#33B5F2]">مدعوم بـ Gemini · مسودات إرشادية</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="إغلاق المساعد"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F8FC]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`max-w-[88%] px-3.5 py-2.5 rounded-xl text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#0066B3] text-white mr-auto rounded-tl-sm'
                    : 'bg-white text-slate-800 border border-slate-200 ml-auto rounded-tr-sm'
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 px-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0066B3]" />
                <span>جاري صياغة الرد...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {messages.length <= 2 && (
            <div className="px-3 pt-2 pb-1 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => void sendMessage(prompt)}
                  className="text-[11px] px-2.5 py-1 rounded-md bg-slate-100 hover:bg-[#0066B3]/10 text-[#0B254E] transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب سؤالك هنا..."
              className="flex-1 text-xs px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#0066B3] bg-[#F5F8FC] text-slate-900"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-lg bg-[#0B254E] text-white hover:bg-[#0066B3] disabled:opacity-50 transition-colors cursor-pointer"
              aria-label="إرسال"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#0B254E] text-white shadow-lg border border-[#33B5F2]/40 hover:bg-[#0066B3] transition-colors cursor-pointer text-xs font-bold"
          aria-label="فتح مساعد بوصلة الذكي"
        >
          <MessageSquare className="w-4 h-4 text-[#FFB82B]" />
          <span className="whitespace-nowrap">مساعد بوصلة</span>
        </button>
      )}
    </div>
  );
}
