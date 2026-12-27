'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  collection,
  query,
  where,
  limit,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, WORKSPACE_ID } from '@/lib/firebase';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import WorkspaceAuthGate from '@/components/workspace/WorkspaceAuthGate';
import { Plus, Sparkles, Loader2, X, CheckCircle2 } from 'lucide-react';

interface TicketDoc {
  id: string;
  ownerId: string;
  requesterName: string;
  organization?: string;
  subject: string;
  message: string;
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'resolved';
  aiSuggestedReply?: string;
  finalReply?: string;
}

const STATUS_AR: Record<TicketDoc['status'], string> = {
  open: 'مفتوحة',
  in_progress: 'قيد المعالجة',
  resolved: 'تم الحل',
};

const PRIO_AR: Record<TicketDoc['priority'], string> = {
  low: 'منخفضة',
  medium: 'متوسطة',
  high: 'عاجلة',
};

export default function TicketsPage() {
  const { user, authReady, isTeamMember } = useFirebase();
  const { showToast } = useToast();

  const [tickets, setTickets] = useState<TicketDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [suggestingId, setSuggestingId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const [requesterName, setRequesterName] = useState('');
  const [organization, setOrganization] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<TicketDoc['priority']>('medium');
  const [saving, setSaving] = useState(false);

  const loadTickets = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const q = isTeamMember
        ? query(collection(db, 'tickets'), where('workspaceId', '==', WORKSPACE_ID), limit(100))
        : query(collection(db, 'tickets'), where('ownerId', '==', user.uid), limit(50));
      const snap = await getDocs(q);
      const rows = snap.docs.map((d) => ({ ...(d.data() as Omit<TicketDoc, 'id'>), id: d.id }));
      setTickets(rows);
      const drafts: Record<string, string> = {};
      rows.forEach((r) => {
        drafts[r.id] = r.finalReply || r.aiSuggestedReply || '';
      });
      setReplyDrafts(drafts);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'tickets');
    } finally {
      setLoading(false);
    }
  }, [user, isTeamMember]);

  useEffect(() => {
    if (authReady && user) void loadTickets();
  }, [authReady, user, loadTickets]);

  const handleCreate = async () => {
    if (!user || !requesterName.trim() || subject.trim().length < 2 || message.trim().length < 2) {
      showToast('أدخل اسم المرسل والموضوع وتفاصيل الاستفسار', 'info');
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'tickets'), {
        workspaceId: WORKSPACE_ID,
        ownerId: user.uid,
        requesterName: requesterName.trim().slice(0, 120),
        organization: organization.trim().slice(0, 140),
        subject: subject.trim().slice(0, 200),
        message: message.trim().slice(0, 3000),
        priority,
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('تم تسجيل الاستفسار بنجاح', 'success');
      setRequesterName('');
      setOrganization('');
      setSubject('');
      setMessage('');
      setShowForm(false);
      await loadTickets();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'tickets');
    } finally {
      setSaving(false);
    }
  };

  const handleSuggestReply = async (ticket: TicketDoc) => {
    setSuggestingId(ticket.id);
    try {
      const res = await fetch('/api/ai/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'ticket_reply',
          title: ticket.subject,
          tone: 'رسمية متعاطفة وواضحة',
          content: `المرسل: ${ticket.requesterName}${ticket.organization ? ` (${ticket.organization})` : ''}\nالرسالة:\n${ticket.message}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذّر اقتراح الرد');
      const suggested = String(data.text || '').slice(0, 3900);
      await updateDoc(doc(db, 'tickets', ticket.id), {
        aiSuggestedReply: suggested,
        status: ticket.status === 'open' ? 'in_progress' : ticket.status,
        updatedAt: serverTimestamp(),
      });
      setReplyDrafts((prev) => ({ ...prev, [ticket.id]: suggested }));
      showToast('تم اقتراح مسودة رد عبر Gemini — راجعها قبل الاعتماد', 'success');
      await loadTickets();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'حدث خطأ مع Gemini', 'error');
    } finally {
      setSuggestingId(null);
    }
  };

  const handleResolve = async (ticket: TicketDoc) => {
    try {
      await updateDoc(doc(db, 'tickets', ticket.id), {
        finalReply: (replyDrafts[ticket.id] || '').slice(0, 3900),
        status: 'resolved',
        updatedAt: serverTimestamp(),
      });
      showToast('تم حفظ الرد وإغلاق التذكرة', 'success');
      await loadTickets();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tickets/${ticket.id}`);
    }
  };

  if (!authReady) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#0066B3]" />
        <span>جاري التحميل...</span>
      </div>
    );
  }
  if (!user) return <WorkspaceAuthGate />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6">
        <div>
          <h2 className="font-cairo font-extrabold text-xl text-[#0B254E]">خدمة المتعاملين والاستفسارات</h2>
          <p className="text-sm text-slate-600 mt-1">
            استقبال الشكاوى والاستفسارات الإعلامية واقتراح ردود رسمية متوازنة عبر Gemini مع اعتماد بشري قبل الإرسال.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold shrink-0"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? 'إغلاق' : 'تذكرة جديدة'}</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">اسم المرسل</span>
              <input value={requesterName} onChange={(e) => setRequesterName(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">الجهة (اختياري)</span>
              <input value={organization} onChange={(e) => setOrganization(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">الأولوية</span>
              <select value={priority} onChange={(e) => setPriority(e.target.value as TicketDoc['priority'])} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white">
                <option value="low">منخفضة</option>
                <option value="medium">متوسطة</option>
                <option value="high">عاجلة</option>
              </select>
            </label>
          </div>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="موضوع الاستفسار أو الشكوى" className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
          <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="نص الرسالة..." className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
          <button onClick={() => void handleCreate()} disabled={saving} className="px-5 py-2.5 rounded-lg bg-[#0066B3] hover:bg-[#0B254E] text-white font-bold">
            {saving ? 'جاري التسجيل...' : 'تسجيل التذكرة'}
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-slate-500 text-sm">جاري جلب التذاكر...</div>
      ) : tickets.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">
          لا توجد استفسارات مسجّلة حالياً.
        </div>
      ) : (
        <div className="space-y-4">
          {tickets.map((t) => (
            <div key={t.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500">
                    {t.requesterName}{t.organization ? ` · ${t.organization}` : ''} · الأولوية: {PRIO_AR[t.priority]} ·{' '}
                    <span className="font-bold text-[#0066B3]">{STATUS_AR[t.status]}</span>
                  </p>
                  <h3 className="font-cairo font-bold text-base text-[#0B254E] mt-0.5">{t.subject}</h3>
                </div>
                <button
                  onClick={() => void handleSuggestReply(t)}
                  disabled={suggestingId === t.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold disabled:opacity-60"
                >
                  {suggestingId === t.id ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FFB82B]" /> : <Sparkles className="w-3.5 h-3.5 text-[#FFB82B]" />}
                  <span>اقتراح رد بـ Gemini</span>
                </button>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{t.message}</p>
              <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
                <textarea
                  rows={3}
                  value={replyDrafts[t.id] ?? ''}
                  onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                  placeholder="اكتب الرد الرسمي النهائي أو استخدم زر اقتراح رد بـ Gemini..."
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-[#F5F8FC]/60 text-sm"
                />
                <button
                  onClick={() => void handleResolve(t)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>اعتماد الرد وإغلاق التذكرة</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
