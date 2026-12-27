'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  collection,
  query,
  where,
  limit,
  getDocs,
  doc,
  updateDoc,
  serverTimestamp,
  orderBy,
} from 'firebase/firestore';
import { db, WORKSPACE_ID } from '@/lib/firebase';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { logAuditAction } from '@/lib/audit';
import { seedBouslaWorkspace, isWorkspaceSeeded } from '@/lib/seed';
import { DEFAULT_DEPARTMENTS } from '@/lib/data/departments-and-reputation';
import {
  ROLE_LABELS,
  DEPARTMENT_LABELS,
  STATUS_LABELS,
  type DepartmentRecord,
  type DepartmentKey,
  type UserProfile,
  type UserRole,
  type ReviewStatus,
  type TemplateSubmissionRecord,
} from '@/lib/types-bousla';
import WorkspaceAuthGate from '@/components/workspace/WorkspaceAuthGate';
import {
  ShieldCheck,
  Database,
  CheckCircle2,
  XCircle,
  Loader2,
  Save,
  Users,
  ClipboardCheck,
  Building2,
  History,
  RefreshCw,
} from 'lucide-react';

interface PressDoc {
  id: string;
  title: string;
  authorName: string;
  sector?: string;
  content: string;
  status: string;
  reviewNote?: string;
  aiGenerated?: boolean;
}

interface AuditLogDoc {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetTitle: string;
  createdAt?: { seconds?: number };
}

type AdminTab = 'approvals' | 'departments' | 'users' | 'audit';

export default function AdminPage() {
  const { user, profile, authReady, isAdmin, isApprover } = useFirebase();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('approvals');
  const [loading, setLoading] = useState(false);
  const [seeded, setSeeded] = useState<boolean | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Approvals data
  const [submissions, setSubmissions] = useState<TemplateSubmissionRecord[]>([]);
  const [pressItems, setPressItems] = useState<PressDoc[]>([]);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_review' | 'draft' | 'approved'>('all');

  // Departments data
  const [departments, setDepartments] = useState<DepartmentRecord[]>(DEFAULT_DEPARTMENTS);
  const [savingDeptId, setSavingDeptId] = useState<string | null>(null);

  // Users data
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [savingUid, setSavingUid] = useState<string | null>(null);

  // Audit logs
  const [auditLogs, setAuditLogs] = useState<AuditLogDoc[]>([]);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const seedStatus = await isWorkspaceSeeded();
      setSeeded(seedStatus);

      // Departments (publicly readable)
      try {
        const dSnap = await getDocs(
          query(
            collection(db, 'departments'),
            where('domain', 'in', ['professional', 'academic', 'careers']),
            limit(20)
          )
        );
        if (!dSnap.empty) {
          const rows = dSnap.docs.map((d) => ({ ...(d.data() as DepartmentRecord), id: d.id }));
          rows.sort((a, b) => (a.code || a.id).localeCompare(b.code || b.id));
          setDepartments(rows);
        } else {
          setDepartments(DEFAULT_DEPARTMENTS);
        }
      } catch (err) {
        console.warn('Departments fetch skipped:', err);
      }

      if (isApprover) {
        // Template submissions (all for approver)
        try {
          const tSnap = await getDocs(
            query(collection(db, 'templateSubmissions'), limit(50))
          );
          setSubmissions(
            tSnap.docs.map((d) => ({ ...(d.data() as TemplateSubmissionRecord), id: d.id }))
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'templateSubmissions');
        }

        // Press releases
        try {
          const pSnap = await getDocs(
            query(
              collection(db, 'pressReleases'),
              where('workspaceId', '==', WORKSPACE_ID),
              limit(50)
            )
          );
          setPressItems(pSnap.docs.map((d) => ({ ...(d.data() as Omit<PressDoc, 'id'>), id: d.id })));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'pressReleases');
        }

        // Users
        try {
          const uSnap = await getDocs(query(collection(db, 'users'), limit(100)));
          setUsersList(uSnap.docs.map((d) => d.data() as UserProfile));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'users');
        }

        // Audit logs
        try {
          const aSnap = await getDocs(
            query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(50))
          );
          setAuditLogs(
            aSnap.docs.map((d) => ({ ...(d.data() as Omit<AuditLogDoc, 'id'>), id: d.id }))
          );
        } catch {
          const fallbackSnap = await getDocs(query(collection(db, 'auditLogs'), limit(50)));
          setAuditLogs(
            fallbackSnap.docs.map((d) => ({ ...(d.data() as Omit<AuditLogDoc, 'id'>), id: d.id }))
          );
        }
      } else {
        // Non-approver: show only own template submissions
        const mySubSnap = await getDocs(
          query(
            collection(db, 'templateSubmissions'),
            where('ownerId', '==', user.uid),
            limit(30)
          )
        );
        setSubmissions(
          mySubSnap.docs.map((d) => ({ ...(d.data() as TemplateSubmissionRecord), id: d.id }))
        );
      }
    } catch (err) {
      console.error(err);
      showToast('حدث خطأ أثناء تحميل بيانات الإدارة', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, isApprover, showToast]);

  useEffect(() => {
    if (authReady && user) {
      void loadAll();
    }
  }, [authReady, user, loadAll]);

  const handleSeed = async () => {
    if (!profile || !isAdmin) return;
    setSeeding(true);
    try {
      const res = await seedBouslaWorkspace(profile);
      showToast(`تمت تهيئة ${res.departments} دوائر و${res.records} سجلاً تشغيلياً بنجاح`, 'success');
      setSeeded(true);
      await loadAll();
    } catch (err) {
      console.error(err);
      showToast('تعذّرت تهيئة البيانات التجريبية. تحقق من الصلاحيات.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleReviewTemplate = async (item: TemplateSubmissionRecord, newStatus: ReviewStatus) => {
    if (!item.id || !profile || !isApprover) return;
    const note = (reviewNotes[item.id] ?? item.reviewNote ?? '').trim().slice(0, 1500);
    try {
      await updateDoc(doc(db, 'templateSubmissions', item.id), {
        status: newStatus,
        reviewNote: note,
        reviewedBy: (profile.displayName || profile.email).slice(0, 120),
        updatedAt: serverTimestamp(),
      });
      await logAuditAction(
        profile,
        newStatus === 'approved' ? 'اعتماد قالب تشغيلي' : 'طلب تعديل على قالب',
        'templateSubmissions',
        item.campaignName || item.templateTitle
      );
      showToast(
        newStatus === 'approved' ? 'تم اعتماد القالب بنجاح' : 'تم إرسال ملاحظات التعديل',
        'success'
      );
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `templateSubmissions/${item.id}`);
    }
  };

  const handleReviewPress = async (
    item: PressDoc,
    newStatus: 'approved' | 'draft' | 'distributed'
  ) => {
    if (!profile || !isApprover) return;
    const note = (reviewNotes[`press-${item.id}`] ?? item.reviewNote ?? '').trim().slice(0, 1200);
    try {
      await updateDoc(doc(db, 'pressReleases', item.id), {
        status: newStatus,
        reviewNote: note,
        updatedAt: serverTimestamp(),
      });
      await logAuditAction(
        profile,
        newStatus === 'approved'
          ? 'اعتماد بيان صحفي'
          : newStatus === 'distributed'
          ? 'تحديث حالة البيان إلى موزّع'
          : 'إرجاع بيان صحفي للمراجعة',
        'pressReleases',
        item.title
      );
      showToast('تم تحديث حالة البيان الصحفي', 'success');
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `pressReleases/${item.id}`);
    }
  };

  const handleDeptChange = (
    deptId: string,
    field: keyof Pick<DepartmentRecord, 'name' | 'subtitle' | 'leadName' | 'leadRole' | 'supervisorName' | 'deliverablesSummary'>,
    value: string
  ) => {
    setDepartments((prev) =>
      prev.map((d) => (d.id === deptId ? { ...d, [field]: value } : d))
    );
  };

  const handleSaveDepartment = async (dept: DepartmentRecord) => {
    if (!profile || !isApprover) return;
    setSavingDeptId(dept.id);
    try {
      if (seeded === false) {
        showToast('اضغط أولاً على «تهيئة البيانات الأساسية» لحفظ الدوائر الخمس لأول مرة', 'info');
        setSavingDeptId(null);
        return;
      }
      await updateDoc(doc(db, 'departments', dept.id), {
        name: dept.name.trim().slice(0, 140),
        subtitle: (dept.subtitle || '').trim().slice(0, 260),
        leadName: dept.leadName.trim().slice(0, 120),
        leadRole: (dept.leadRole || '').trim().slice(0, 120),
        supervisorName: dept.supervisorName.trim().slice(0, 120),
        deliverablesSummary: (dept.deliverablesSummary || '').trim().slice(0, 500),
        updatedAt: serverTimestamp(),
        updatedBy: profile.uid,
      });
      await logAuditAction(profile, 'تحديث بيانات دائرة', 'departments', `${dept.name} — ${dept.leadName}`);
      showToast(`تم حفظ تعديلات ${dept.name}`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `departments/${dept.id}`);
    } finally {
      setSavingDeptId(null);
    }
  };

  const handleUserFieldChange = (
    uid: string,
    field: keyof Pick<UserProfile, 'role' | 'department' | 'title' | 'active'>,
    value: string | boolean
  ) => {
    setUsersList((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, [field]: value } : u))
    );
  };

  const handleSaveUser = async (target: UserProfile) => {
    if (!profile || !isAdmin) return;
    setSavingUid(target.uid);
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        displayName: target.displayName.slice(0, 120),
        role: target.role,
        department: target.department,
        title: (target.title || '').slice(0, 120),
        active: Boolean(target.active),
        updatedAt: serverTimestamp(),
      });
      await logAuditAction(
        profile,
        `تعديل صلاحية مستخدم إلى ${ROLE_LABELS[target.role]}`,
        'users',
        target.email
      );
      showToast(`تم تحديث صلاحيات ${target.displayName}`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    } finally {
      setSavingUid(null);
    }
  };

  if (!authReady) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#0066B3]" />
        <span>جاري التحقق من الجلسة...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <WorkspaceAuthGate
        title="الدخول إلى الإدارة والصلاحيات"
        description="تتيح هذه الوحدة للمشرف ومدير النظام ومنسقة الجودة اعتماد المحتوى وتعديل أسماء مسؤولات الدوائر وإدارة الصلاحيات وسجل التدقيق."
      />
    );
  }

  const filteredTemplates = submissions.filter((s) =>
    statusFilter === 'all' ? true : s.status === statusFilter
  );
  const filteredPress = pressItems.filter((p) =>
    statusFilter === 'all' ? true : p.status === statusFilter
  );

  const pendingCount =
    submissions.filter((s) => s.status === 'pending_review').length +
    pressItems.filter((p) => p.status === 'pending_review').length;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#0066B3] text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            <span>مركز الحوكمة والاعتماد البشري · {profile ? ROLE_LABELS[profile.role] : 'عضو'}</span>
          </div>
          <h2 className="font-cairo font-extrabold text-xl md:text-2xl text-[#0B254E]">
            الإدارة والصلاحيات ومراجعة المحتوى
          </h2>
          <p className="text-sm text-slate-600">
            اعتمد مسودات الطالبات والبيانات الصحفية، عدّل أسماء مسؤولات الدوائر الخمس، وأدر صلاحيات الفريق وسجل التدقيق غير القابل للتعديل.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => void loadAll()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-[#0066B3] text-xs font-bold text-[#0B254E] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>

          {isAdmin && (
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FFB82B] hover:bg-[#FFC74D] text-[#0B254E] text-xs font-extrabold transition-colors disabled:opacity-60"
            >
              {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
              <span>{seeded ? 'إعادة تهيئة البيانات التجريبية' : 'تهيئة البيانات الأساسية للعرض'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Role notice for non-approvers */}
      {!isApprover && (
        <div className="bg-[#FFF8E6] border border-[#FFB82B]/40 rounded-xl p-4 text-sm text-[#0B254E]">
          <strong>صلاحية العرض الحالية:</strong> {profile ? ROLE_LABELS[profile.role] : 'عضو'}.
          يمكنك استعراض مسودات القوالب الخاصة بك. لاعتماد المحتوى أو إدارة الدوائر والمستخدمين، اطلب من مدير النظام ترقية حسابك.
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'approvals' as AdminTab, label: `طابور المراجعات (${pendingCount})`, icon: ClipboardCheck },
          ...(isApprover
            ? [
                { id: 'departments' as AdminTab, label: 'الدوائر الخمس والأسماء', icon: Building2 },
                { id: 'users' as AdminTab, label: `المستخدمون والصلاحيات (${usersList.length})`, icon: Users },
                { id: 'audit' as AdminTab, label: 'سجل التدقيق', icon: History },
              ]
            : []),
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                active
                  ? 'bg-[#0B254E] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0066B3]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: APPROVAL QUEUE */}
      {tab === 'approvals' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {[
              { id: 'all', label: 'الكل' },
              { id: 'pending_review', label: 'بانتظار المراجعة' },
              { id: 'draft', label: 'مسودات' },
              { id: 'approved', label: 'معتمد' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id as typeof statusFilter)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  statusFilter === f.id
                    ? 'bg-[#0066B3] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Template Submissions */}
          <section className="space-y-3">
            <h3 className="font-cairo font-bold text-base text-[#0B254E]">
              مشاركات القوالب العشرة ({filteredTemplates.length})
            </h3>
            {filteredTemplates.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center text-sm text-slate-500">
                لا توجد قوالب مطابقة للتصفية الحالية. يمكن تعبئة أي قالب وحفظه من صفحة «المجال المهني».
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTemplates.map((sub) => (
                  <div
                    key={sub.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#0066B3] font-bold">
                          قالب رقم {sub.templateNumber} · {sub.templateTitle}
                        </p>
                        <h4 className="font-cairo font-bold text-base text-[#0B254E]">
                          {sub.campaignName}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          بواسطة: {sub.authorName} · الحالة: {STATUS_LABELS[sub.status] || sub.status}
                          {sub.aiGenerated ? ' · استعانت بـ Gemini كمسودة أولى' : ''}
                        </p>
                      </div>
                    </div>
                    <pre className="whitespace-pre-wrap font-tajawal text-sm text-slate-700 bg-[#F5F8FC] border border-slate-200 rounded-lg p-3.5 max-h-48 overflow-y-auto leading-relaxed">
                      {sub.finalContent}
                    </pre>
                    {sub.reviewNote && (
                      <p className="text-xs text-slate-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                        <strong>ملاحظة المراجع ({sub.reviewedBy || 'المشرف'}):</strong> {sub.reviewNote}
                      </p>
                    )}
                    {isApprover && sub.id && (
                      <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100">
                        <input
                          type="text"
                          value={reviewNotes[sub.id] ?? sub.reviewNote ?? ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [sub.id!]: e.target.value }))
                          }
                          placeholder="أضف ملاحظة المراجعة أو سبب طلب التعديل..."
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
                        />
                        <button
                          onClick={() => void handleReviewTemplate(sub, 'approved')}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>اعتماد نهائي</span>
                        </button>
                        <button
                          onClick={() => void handleReviewTemplate(sub, 'changes_requested')}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold shrink-0"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>طلب تعديل</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Press Releases Queue */}
          {isApprover && (
            <section className="space-y-3">
              <h3 className="font-cairo font-bold text-base text-[#0B254E]">
                البيانات الصحفية ({filteredPress.length})
              </h3>
              {filteredPress.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center text-sm text-slate-500">
                  لا توجد بيانات صحفية حالياً. يمكنك تهيئة البيانات التجريبية أو إنشاء بيان جديد من صفحة «البيانات الصحفية».
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredPress.map((p) => (
                    <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <div>
                        <h4 className="font-cairo font-bold text-base text-[#0B254E]">{p.title}</h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {p.authorName} · {p.sector || 'عام'} · الحالة:{' '}
                          {p.status === 'distributed'
                            ? 'موزّع على الصحفيين'
                            : p.status === 'approved'
                            ? 'معتمد'
                            : p.status === 'pending_review'
                            ? 'بانتظار المراجعة'
                            : 'مسودة'}
                        </p>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed line-clamp-3">{p.content}</p>
                      <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100">
                        <input
                          type="text"
                          value={reviewNotes[`press-${p.id}`] ?? p.reviewNote ?? ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [`press-${p.id}`]: e.target.value }))
                          }
                          placeholder="ملاحظة المشرف على البيان الصحفي..."
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
                        />
                        <button
                          onClick={() => void handleReviewPress(p, 'approved')}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>اعتماد</span>
                        </button>
                        <button
                          onClick={() => void handleReviewPress(p, 'draft')}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold shrink-0"
                        >
                          <span>إرجاع كمسودة</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 2: EDITABLE 5 DEPARTMENTS */}
      {tab === 'departments' && isApprover && (
        <div className="space-y-4">
          {seeded === false && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
              ملاحظة: لم تُهيأ الدوائر الخمس في Firestore بعد. اضغط على زر «تهيئة البيانات الأساسية للعرض» بالأعلى مرة واحدة لتمكين الحفظ المباشر.
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {departments.map((dept) => (
              <div
                key={dept.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <span className="text-xs font-bold text-[#0066B3]">
                    {dept.code || dept.id} · {dept.domain === 'professional' ? 'المجال المهني' : dept.domain === 'academic' ? 'المجال الأكاديمي' : 'سوق العمل'}
                  </span>
                  <button
                    onClick={() => void handleSaveDepartment(dept)}
                    disabled={savingDeptId === dept.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white text-xs font-bold disabled:opacity-60"
                  >
                    {savingDeptId === dept.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>حفظ</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-600">اسم الدائرة</span>
                    <input
                      type="text"
                      value={dept.name}
                      onChange={(e) => handleDeptChange(dept.id, 'name', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-600">اسم المسؤولة (الطالبة)</span>
                    <input
                      type="text"
                      value={dept.leadName}
                      onChange={(e) => handleDeptChange(dept.id, 'leadName', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-600">المسمى / الدور</span>
                    <input
                      type="text"
                      value={dept.leadRole || ''}
                      onChange={(e) => handleDeptChange(dept.id, 'leadRole', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-600">المشرف الأكاديمي</span>
                    <input
                      type="text"
                      value={dept.supervisorName}
                      onChange={(e) => handleDeptChange(dept.id, 'supervisorName', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-bold text-slate-600">ملخص المخرجات</span>
                  <textarea
                    rows={2}
                    value={dept.deliverablesSummary || ''}
                    onChange={(e) => handleDeptChange(dept.id, 'deliverablesSummary', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0066B3]"
                  />
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: USERS & RBAC */}
      {tab === 'users' && isApprover && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#F5F8FC] border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3.5 px-4 font-bold">الاسم والبريد</th>
                  <th className="py-3.5 px-4 font-bold">الدور والصلاحية</th>
                  <th className="py-3.5 px-4 font-bold">الدائرة</th>
                  <th className="py-3.5 px-4 font-bold">المسمى</th>
                  <th className="py-3.5 px-4 font-bold">الحالة</th>
                  {isAdmin && <th className="py-3.5 px-4 font-bold">حفظ</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-[#0B254E]">{u.displayName}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{u.email}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        disabled={!isAdmin}
                        value={u.role}
                        onChange={(e) =>
                          handleUserFieldChange(u.uid, 'role', e.target.value as UserRole)
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#0066B3] disabled:bg-slate-50"
                      >
                        {Object.entries(ROLE_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        disabled={!isAdmin}
                        value={u.department}
                        onChange={(e) =>
                          handleUserFieldChange(
                            u.uid,
                            'department',
                            e.target.value as DepartmentKey
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#0066B3] disabled:bg-slate-50"
                      >
                        {Object.entries(DEPARTMENT_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <input
                        type="text"
                        disabled={!isAdmin}
                        value={u.title || ''}
                        onChange={(e) => handleUserFieldChange(u.uid, 'title', e.target.value)}
                        className="w-40 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0066B3] disabled:bg-slate-50"
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={!isAdmin}
                          checked={u.active}
                          onChange={(e) => handleUserFieldChange(u.uid, 'active', e.target.checked)}
                          className="rounded border-slate-300 text-[#0066B3]"
                        />
                        <span>{u.active ? 'نشط' : 'معلّق'}</span>
                      </label>
                    </td>
                    {isAdmin && (
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => void handleSaveUser(u)}
                          disabled={savingUid === u.uid}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B254E] hover:bg-[#0066B3] text-white font-bold disabled:opacity-60"
                        >
                          {savingUid === u.uid ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Save className="w-3 h-3" />
                          )}
                          <span>تطبيق</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!isAdmin && (
            <div className="p-3.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600">
              تعديل الصلاحيات متاح لمدير النظام فقط (`super_admin`).
            </div>
          )}
        </div>
      )}

      {/* TAB 4: AUDIT LOG */}
      {tab === 'audit' && isApprover && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {auditLogs.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              لا توجد عمليات مسجّلة في سجل التدقيق بعد.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#F5F8FC] border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-3 px-4 font-bold">المنفّذ</th>
                    <th className="py-3 px-4 font-bold">العملية</th>
                    <th className="py-3 px-4 font-bold">القسم</th>
                    <th className="py-3 px-4 font-bold">الهدف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#0B254E]">{log.actorName}</p>
                        <p className="text-[11px] text-slate-500">
                          {ROLE_LABELS[log.actorRole as UserRole] || log.actorRole}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{log.action}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{log.targetType}</td>
                      <td className="py-3 px-4 text-slate-700">{log.targetTitle}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
