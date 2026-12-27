'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  collection,
  query,
  where,
  limit,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, WORKSPACE_ID } from '@/lib/firebase';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import WorkspaceAuthGate from '@/components/workspace/WorkspaceAuthGate';
import { Plus, Search, Loader2, Trash2, X } from 'lucide-react';

interface JournalistDoc {
  id: string;
  ownerId: string;
  name: string;
  outlet: string;
  beat: string;
  tier: 'A' | 'B' | 'C';
  contactChannel?: string;
  relationshipScore: number;
  notes?: string;
}

export default function JournalistsPage() {
  const { user, authReady, isApprover } = useFirebase();
  const { showToast } = useToast();

  const [list, setList] = useState<JournalistDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | 'A' | 'B' | 'C'>('all');
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [outlet, setOutlet] = useState('');
  const [beat, setBeat] = useState('');
  const [tier, setTier] = useState<'A' | 'B' | 'C'>('A');
  const [contactChannel, setContactChannel] = useState('');
  const [relationshipScore, setRelationshipScore] = useState(75);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadList = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'journalists'), where('workspaceId', '==', WORKSPACE_ID), limit(100))
      );
      setList(snap.docs.map((d) => ({ ...(d.data() as Omit<JournalistDoc, 'id'>), id: d.id })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'journalists');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) void loadList();
  }, [authReady, user, loadList]);

  const handleAdd = async () => {
    if (!user || name.trim().length < 2 || !outlet.trim() || !beat.trim()) {
      showToast('أدخل الاسم والمؤسسة الإعلامية ومجال التغطية', 'info');
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'journalists'), {
        workspaceId: WORKSPACE_ID,
        ownerId: user.uid,
        name: name.trim().slice(0, 120),
        outlet: outlet.trim().slice(0, 140),
        beat: beat.trim().slice(0, 120),
        tier,
        contactChannel: contactChannel.trim().slice(0, 180),
        relationshipScore: Math.max(0, Math.min(100, Math.round(Number(relationshipScore) || 0))),
        notes: notes.trim().slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('تم إضافة الصحفي إلى الدليل', 'success');
      setName('');
      setOutlet('');
      setBeat('');
      setContactChannel('');
      setNotes('');
      setShowForm(false);
      await loadList();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'journalists');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (j: JournalistDoc) => {
    try {
      await deleteDoc(doc(db, 'journalists', j.id));
      showToast('تم الحذف من الدليل', 'info');
      await loadList();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `journalists/${j.id}`);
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

  const filtered = list.filter((j) => {
    const matchTier = tierFilter === 'all' || j.tier === tierFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      j.name.toLowerCase().includes(q) ||
      j.outlet.toLowerCase().includes(q) ||
      j.beat.toLowerCase().includes(q);
    return matchTier && matchQ;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6">
        <div>
          <h2 className="font-cairo font-extrabold text-xl text-[#0B254E]">دليل الصحفيين والمؤثرين</h2>
          <p className="text-sm text-slate-600 mt-1">
            قاعدة بيانات منظمة لتصنيف وسائل الإعلام حسب الفئة ومجال التغطية وجودة العلاقة المهنية.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold shrink-0"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? 'إغلاق' : 'إضافة صحفي'}</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">الاسم</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">المؤسسة الإعلامية</span>
              <input value={outlet} onChange={(e) => setOutlet(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">مجال التغطية</span>
              <input value={beat} onChange={(e) => setBeat(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">الفئة</span>
              <select value={tier} onChange={(e) => setTier(e.target.value as 'A' | 'B' | 'C')} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-white">
                <option value="A">فئة A (رئيسي)</option>
                <option value="B">فئة B (متخصص)</option>
                <option value="C">فئة C (داعم)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">قناة التواصل</span>
              <input value={contactChannel} onChange={(e) => setContactChannel(e.target.value)} placeholder="بريد أو وسيلة مهنية" className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">قوة العلاقة (0–100)</span>
              <input type="number" min={0} max={100} value={relationshipScore} onChange={(e) => setRelationshipScore(Number(e.target.value))} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 font-mono tabular-nums" />
            </label>
          </div>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ملاحظات تحريرية أو أوقات تواصل مفضلة..." className="w-full px-3 py-2.5 rounded-lg border border-slate-200" />
          <button onClick={() => void handleAdd()} disabled={saving} className="px-5 py-2.5 rounded-lg bg-[#0066B3] hover:bg-[#0B254E] text-white font-bold">
            {saving ? 'جاري الحفظ...' : 'حفظ في الدليل'}
          </button>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالاسم أو المؤسسة أو مجال التغطية..."
            className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
          />
        </div>
        <div className="flex gap-2 text-xs">
          {(['all', 'A', 'B', 'C'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTierFilter(t)}
              className={`px-3.5 py-2 rounded-lg font-bold ${
                tierFilter === t ? 'bg-[#0B254E] text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {t === 'all' ? 'الكل' : `فئة ${t}`}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-slate-500 text-sm">جاري التحميل...</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">لا توجد نتائج مطابقة في الدليل.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#F5F8FC] border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3.5 px-4 font-bold">الصحفي</th>
                  <th className="py-3.5 px-4 font-bold">المؤسسة</th>
                  <th className="py-3.5 px-4 font-bold">التخصص</th>
                  <th className="py-3.5 px-4 font-bold">الفئة</th>
                  <th className="py-3.5 px-4 font-bold">قوة العلاقة</th>
                  <th className="py-3.5 px-4 font-bold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-[#0B254E]">{j.name}</p>
                      {j.contactChannel && <p className="text-xs text-slate-500 font-mono">{j.contactChannel}</p>}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{j.outlet}</td>
                    <td className="py-3.5 px-4 text-slate-600">{j.beat}</td>
                    <td className="py-3.5 px-4 font-bold text-[#0066B3]">{j.tier}</td>
                    <td className="py-3.5 px-4 font-mono tabular-nums font-bold text-[#0B254E]">
                      {j.relationshipScore}%
                    </td>
                    <td className="py-3.5 px-4">
                      {(isApprover || j.ownerId === user.uid) && (
                        <button
                          onClick={() => void handleDelete(j)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                          aria-label="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
