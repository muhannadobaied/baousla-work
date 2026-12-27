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
  deleteDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, WORKSPACE_ID } from '@/lib/firebase';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import WorkspaceAuthGate from '@/components/workspace/WorkspaceAuthGate';
import { Plus, Loader2, Trash2, X, Calendar, MapPin, Users } from 'lucide-react';

interface EventDoc {
  id: string;
  ownerId: string;
  title: string;
  eventType: string;
  date: string;
  location: string;
  phase: 'pre' | 'live' | 'post';
  expectedAttendees: number;
  actualAttendees?: number;
  notes?: string;
}

const PHASE_AR: Record<EventDoc['phase'], string> = {
  pre: 'قبل الفعالية',
  live: 'أثناء الفعالية',
  post: 'بعد الفعالية (قياس الأثر)',
};

export default function EventsPage() {
  const { user, authReady, isApprover, isTeamMember } = useFirebase();
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('ورشة توعوية');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('');
  const [expectedAttendees, setExpectedAttendees] = useState(100);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadEvents = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'events'), where('workspaceId', '==', WORKSPACE_ID), limit(50))
      );
      setEvents(snap.docs.map((d) => ({ ...(d.data() as Omit<EventDoc, 'id'>), id: d.id })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'events');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) void loadEvents();
  }, [authReady, user, loadEvents]);

  const handleAdd = async () => {
    if (!user || title.trim().length < 2 || !location.trim()) {
      showToast('أدخل عنوان الفعالية والمكان', 'info');
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'events'), {
        workspaceId: WORKSPACE_ID,
        ownerId: user.uid,
        title: title.trim().slice(0, 200),
        eventType: eventType.trim().slice(0, 100),
        date,
        location: location.trim().slice(0, 180),
        phase: 'pre',
        expectedAttendees: Math.max(0, Math.min(100000, Math.round(Number(expectedAttendees) || 0))),
        actualAttendees: 0,
        notes: notes.trim().slice(0, 3000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('تمت إضافة الفعالية بنجاح', 'success');
      setTitle('');
      setLocation('');
      setNotes('');
      setShowForm(false);
      await loadEvents();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'events');
    } finally {
      setSaving(false);
    }
  };

  const handlePhase = async (ev: EventDoc, phase: EventDoc['phase']) => {
    try {
      await updateDoc(doc(db, 'events', ev.id), {
        phase,
        updatedAt: serverTimestamp(),
      });
      showToast(`تم نقل الفعالية إلى مرحلة: ${PHASE_AR[phase]}`, 'success');
      await loadEvents();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `events/${ev.id}`);
    }
  };

  const handleDelete = async (ev: EventDoc) => {
    try {
      await deleteDoc(doc(db, 'events', ev.id));
      showToast('تم حذف الفعالية', 'info');
      await loadEvents();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `events/${ev.id}`);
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
          <h2 className="font-cairo font-extrabold text-xl text-[#0B254E]">إدارة الفعاليات والمؤتمرات</h2>
          <p className="text-sm text-slate-600 mt-1">
            تتبع كل فعالية عبر المراحل الثلاث: ما قبل الفعالية، أثناء التنفيذ، وما بعد الفعالية وقياس الأثر.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold shrink-0"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? 'إغلاق' : 'فعالية جديدة'}</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="md:col-span-2 space-y-1">
              <span className="font-bold text-slate-700">اسم الفعالية</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">نوع الفعالية</span>
              <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white">
                <option value="ورشة توعوية">ورشة توعوية</option>
                <option value="مؤتمر صحفي">مؤتمر صحفي</option>
                <option value="ندوة أو ملتقى">ندوة أو ملتقى</option>
                <option value="عرض تقديمي">عرض تقديمي</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">التاريخ</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">المكان</span>
              <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">العدد المتوقع للحضور</span>
              <input type="number" min={0} value={expectedAttendees} onChange={(e) => setExpectedAttendees(Number(e.target.value))} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 font-mono tabular-nums" />
            </label>
          </div>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="التجهيزات والترتيبات اللوجستية..." className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
          <button onClick={() => void handleAdd()} disabled={saving} className="px-5 py-2.5 rounded-lg bg-[#0066B3] hover:bg-[#0B254E] text-white font-bold">
            {saving ? 'جاري الحفظ...' : 'حفظ الفعالية'}
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-slate-500 text-sm">جاري جلب الفعاليات...</div>
      ) : events.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">
          لا توجد فعاليات مسجّلة بعد.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {events.map((ev) => {
            const canEdit = isTeamMember || ev.ownerId === user.uid;
            return (
              <div key={ev.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#0066B3]">{ev.eventType} · {PHASE_AR[ev.phase]}</p>
                    <h3 className="font-cairo font-bold text-base text-[#0B254E] mt-0.5">{ev.title}</h3>
                  </div>
                  {(isApprover || ev.ownerId === user.uid) && (
                    <button onClick={() => void handleDelete(ev)} className="text-slate-400 hover:text-rose-600 p-1" aria-label="حذف">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums"><Calendar className="w-3.5 h-3.5 text-[#0066B3]" />{ev.date}</span>
                  <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-[#0066B3]" />{ev.location}</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums"><Users className="w-3.5 h-3.5 text-[#0066B3]" />متوقع: {ev.expectedAttendees}</span>
                </div>
                {ev.notes && <p className="text-xs text-slate-600 leading-relaxed">{ev.notes}</p>}
                {canEdit && (
                  <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100 text-xs">
                    {(['pre', 'live', 'post'] as const).map((p) => (
                      <button
                        key={p}
                        onClick={() => void handlePhase(ev, p)}
                        className={`px-2.5 py-1.5 rounded-lg font-semibold ${
                          ev.phase === p ? 'bg-[#0B254E] text-white' : 'bg-[#F5F8FC] text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {p === 'pre' ? 'قبل' : p === 'live' ? 'أثناء' : 'بعد'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
