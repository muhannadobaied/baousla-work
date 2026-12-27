'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import PortalHeader from '@/components/layout/PortalHeader';
import PortalFooter from '@/components/layout/PortalFooter';
import {
  REPUTATION_FIELDS,
  CRISIS_LIBRARY,
  CRISIS_SCENARIOS,
  MEDIA_FIELDS,
  MONITORING_REPORTS,
} from '@/lib/data/departments-and-reputation';
import {
  CONTENT_FIELDS,
  TEN_TEMPLATES,
  CASE_STUDY_VERIFY,
  type BouslaTemplate,
} from '@/lib/data/content-and-templates';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { logAuditAction } from '@/lib/audit';
import { Loader2, CheckSquare, Square, Search, Send, Sparkles, Save } from 'lucide-react';

type TabKey = 'fields' | 'crises' | 'scenarios' | 'templates' | 'case-study' | 'reports';

function ProfessionalContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'fields';
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [search, setSearch] = useState('');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  // Templates workbench state
  const [selectedTpl, setSelectedTpl] = useState<BouslaTemplate>(TEN_TEMPLATES[0]);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [aiDraft, setAiDraft] = useState('');
  const [finalContent, setFinalContent] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const { user, profile, signInWithGoogle } = useFirebase();
  const { showToast } = useToast();

  const toggleCheck = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleGenerateTemplate = async () => {
    const inputsText = selectedTpl.fields
      .map((f) => `${f.label}: ${formValues[f.key] || '[غير مدخل]'}`)
      .join('\n');

    setGenerating(true);
    try {
      const res = await fetch('/api/ai/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'template',
          title: `القالب ${selectedTpl.number}: ${selectedTpl.title}`,
          tone: 'عربية فصحى مبسطة ومهنية',
          content: inputsText,
          context: `الهدف: ${selectedTpl.purpose}. لا تختلق أي اسم أو رقم أو تاريخ غير موجود.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'تعذّر التوليد عبر Gemini', 'error');
        return;
      }
      setAiDraft(data.text);
      setFinalContent(data.text);
      showToast('تم توليد المسودة الأولى عبر Gemini — يرجى مراجعتها وتعديلها قبل الإرسال', 'success');
    } catch {
      showToast('تعذّر الاتصال بخدمة Gemini', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveTemplate = async (status: 'draft' | 'pending_review') => {
    if (!user || !profile) {
      showToast('يرجى تسجيل الدخول لحفظ القالب في قاعدة البيانات', 'info');
      try {
        await signInWithGoogle();
      } catch {
        return;
      }
      return;
    }

    const campaignName = (formValues.campaignName || selectedTpl.title).trim();
    const contentToSave = finalContent.trim();
    if (!contentToSave) {
      showToast('يرجى توليد المسودة أو كتابة المحتوى قبل الحفظ', 'error');
      return;
    }

    setSaving(true);
    try {
      const inputsSummary = selectedTpl.fields
        .map((f) => `${f.label}: ${formValues[f.key] || '-'}`)
        .join('\n')
        .slice(0, 3900);

      await addDoc(collection(db, 'templateSubmissions'), {
        ownerId: user.uid,
        authorName: profile.displayName.slice(0, 120),
        templateNumber: selectedTpl.number,
        templateTitle: selectedTpl.title.slice(0, 160),
        campaignName: campaignName.slice(0, 180),
        inputsSummary,
        aiDraft: aiDraft.slice(0, 11900),
        finalContent: contentToSave.slice(0, 11900),
        aiGenerated: Boolean(aiDraft),
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await logAuditAction(
        profile,
        status === 'pending_review' ? 'إرسال قالب للمراجعة والاعتماد' : 'حفظ مسودة قالب',
        'template',
        `${selectedTpl.title} — ${campaignName}`
      );

      showToast(
        status === 'pending_review'
          ? 'تم إرسال القالب إلى صندوق المراجعات في الإدارة'
          : 'تم حفظ المسودة في حسابك بنجاح',
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'templateSubmissions');
    } finally {
      setSaving(false);
    }
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'fields', label: 'المجالات المعرفية (15)' },
    { key: 'crises', label: 'مكتبة الأزمات (10)' },
    { key: 'scenarios', label: 'سيناريوهات عربية (5)' },
    { key: 'templates', label: 'القوالب الذكية (10)' },
    { key: 'case-study', label: 'دراسة الحالة' },
    { key: 'reports', label: 'نماذج الرصد (3)' },
  ];

  const allKnowledge = [
    ...REPUTATION_FIELDS.map((p) => ({ id: p.id, dept: 'السمعة والأزمات — غيثاء الشريف', title: p.title, en: p.enTitle, summary: p.summary, sections: p.sections.map((s) => ({ heading: s.heading, text: s.content })) })),
    ...MEDIA_FIELDS.map((p) => ({ id: p.id, dept: 'الإعلام والجمهور — الطالبة الثانية', title: p.title, en: p.enTitle, summary: p.summary, sections: p.sections.map((s) => ({ heading: s.heading, text: s.content })) })),
    ...CONTENT_FIELDS.map((p) => ({ id: p.id, dept: 'المحتوى والحملات — أنسام عبيد', title: p.title, en: p.enTitle, summary: p.summary, sections: p.points })),
  ].filter((k) => !search || k.title.includes(search) || k.summary.includes(search) || k.en.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FC]">
      <PortalHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <p className="text-xs font-semibold text-[#0066B3] mb-2">البوابة العامة · المجال الأول</p>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-cairo text-[#0B254E]">
            المجال المهني في العلاقات العامة
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">
            المرجع المهني العربي الشامل الذي يجمع دوائر السمعة والأزمات، الإعلام والجمهور، والمحتوى والحملات والفعاليات — مع قوالب ذكية متصلة بـ Gemini وخاضعة للمراجعة البشرية.
          </p>

          <div className="flex flex-wrap gap-1.5 mt-6 p-1.5 bg-[#F5F8FC] rounded-xl border border-slate-200 w-fit">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === t.key
                    ? 'bg-[#0B254E] text-white'
                    : 'text-slate-600 hover:text-[#0B254E]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1. Fields */}
        {activeTab === 'fields' && (
          <div className="space-y-6">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث في المجالات المهنية..."
                className="w-full pr-10 pl-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:border-[#0066B3]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {allKnowledge.map((item) => (
                <article key={item.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div>
                    <p className="text-xs text-slate-500">{item.dept} · {item.en}</p>
                    <h2 className="text-lg font-bold font-cairo text-[#0B254E] mt-1">{item.title}</h2>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{item.summary}</p>
                  </div>
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    {item.sections.map((s) => (
                      <div key={s.heading}>
                        <h3 className="text-xs font-bold text-[#0066B3]">{s.heading}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed mt-1">{s.text}</p>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* 2. Crisis Library */}
        {activeTab === 'crises' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {CRISIS_LIBRARY.map((topic) => (
              <div key={topic.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div>
                  <h2 className="text-lg font-bold font-cairo text-[#0B254E]">{topic.title}</h2>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">{topic.summary}</p>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xs font-bold text-[#0066B3]">أهم المبادئ المهنية</h3>
                  <ul className="space-y-1 text-xs text-slate-700 list-disc pr-4">
                    {topic.keyPrinciples.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <h3 className="text-xs font-bold text-[#0B254E]">قائمة المراجعة العملية (Checklist)</h3>
                  {topic.checklist.map((c, idx) => {
                    const key = `${topic.id}-${idx}`;
                    const checked = Boolean(checkedItems[key]);
                    return (
                      <button
                        key={key}
                        onClick={() => toggleCheck(key)}
                        className="w-full flex items-start gap-2.5 text-right text-xs text-slate-700 hover:text-[#0B254E] cursor-pointer"
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <span className={checked ? 'line-through text-slate-400' : ''}>{c}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 3. Scenarios */}
        {activeTab === 'scenarios' && (
          <div className="space-y-5">
            {CRISIS_SCENARIOS.map((sc) => (
              <div key={sc.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <p className="text-xs text-slate-500">{sc.category} · {sc.year}</p>
                <h2 className="text-xl font-bold font-cairo text-[#0B254E]">{sc.title}</h2>
                <p className="text-sm text-slate-700 leading-relaxed">{sc.summary}</p>
                <div className="pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-bold text-[#0066B3] mb-1.5">الدروس المستفادة</h3>
                  <ul className="space-y-1 text-xs text-slate-700 list-disc pr-4">
                    {sc.lessons.map((l, i) => (
                      <li key={i}>{l}</li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-slate-500 mt-3">المصدر: {sc.source}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 4. 10 AI Templates Workbench */}
        {activeTab === 'templates' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
              <h2 className="text-sm font-bold font-cairo text-[#0B254E] px-2 pb-2 border-b border-slate-100">
                اختر قالباً من المكتبة (10 قوالب)
              </h2>
              {TEN_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => {
                    setSelectedTpl(tpl);
                    setFormValues({});
                    setAiDraft('');
                    setFinalContent('');
                  }}
                  className={`w-full text-right px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    selectedTpl.id === tpl.id
                      ? 'bg-[#0B254E] text-white'
                      : 'text-slate-700 hover:bg-[#F5F8FC]'
                  }`}
                >
                  <span className="font-mono ml-2 tabular-nums">{tpl.number}.</span>
                  {tpl.title}
                </button>
              ))}
            </div>

            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <div>
                <p className="text-xs text-[#0066B3] font-semibold">
                  القالب {selectedTpl.number} · يرتبط بـ: {selectedTpl.linkedModule}
                </p>
                <h2 className="text-xl font-bold font-cairo text-[#0B254E] mt-1">
                  {selectedTpl.title}
                </h2>
                <p className="text-sm text-slate-600 mt-1">{selectedTpl.purpose}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {selectedTpl.fields.map((field) => (
                  <div key={field.key} className="space-y-1">
                    <label className="block text-xs font-semibold text-[#0B254E]">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      value={formValues[field.key] || ''}
                      onChange={(e) =>
                        setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      placeholder={field.placeholder}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0066B3] bg-[#F5F8FC]"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => void handleGenerateTemplate()}
                  disabled={generating}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0066B3] text-white text-xs font-bold hover:bg-[#0B254E] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#FFB82B]" />}
                  <span>توليد المسودة الأولى بـ Gemini</span>
                </button>
                <span className="text-xs text-slate-500">
                  دور AI: مسودة أولية فقط — القرار النهائي لك وللمراجع.
                </span>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold text-[#0B254E]">
                  المسودة النهائية القابلة للتعديل البشري
                </label>
                <textarea
                  rows={10}
                  value={finalContent}
                  onChange={(e) => setFinalContent(e.target.value)}
                  placeholder="سيظهر هنا مخرج Gemini لتراجعه وتعدله بحرية قبل الحفظ أو الإرسال للمراجعة..."
                  className="w-full p-4 rounded-xl border border-slate-200 text-sm leading-relaxed focus:outline-none focus:border-[#0066B3] bg-[#F5F8FC]"
                />
                <p className="text-[11px] text-amber-700 font-medium">
                  تنبيه القاعدة الذهبية: راجع الأسماء والتواريخ والأرقام والموافقات قبل إرسال القالب للاعتماد.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => void handleSaveTemplate('draft')}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-[#0B254E] text-xs font-bold hover:border-[#0066B3] cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ كمسودة</span>
                </button>
                <button
                  onClick={() => void handleSaveTemplate('pending_review')}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B254E] text-white text-xs font-bold hover:bg-[#0066B3] cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4 text-[#FFB82B]" />
                  <span>إرسال للمراجعة والاعتماد</span>
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-bold text-[#0B254E] mb-2">معايير المراجعة لهذا القالب</h3>
                <ul className="space-y-1 text-xs text-slate-600 list-disc pr-4">
                  {selectedTpl.reviewChecklist.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* 5. Case Study */}
        {activeTab === 'case-study' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
              <p className="text-xs text-[#0066B3] font-semibold">{CASE_STUDY_VERIFY.subtitle}</p>
              <h2 className="text-2xl font-extrabold font-cairo text-[#0B254E]">{CASE_STUDY_VERIFY.title}</h2>
              <p className="text-sm text-slate-700 leading-relaxed">{CASE_STUDY_VERIFY.executiveSummary}</p>
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
                {CASE_STUDY_VERIFY.disclaimer}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h3 className="text-lg font-bold font-cairo text-[#0B254E]">خطة المحتوى والأنشطة (4 أسابيع)</h3>
                <div className="divide-y divide-slate-100">
                  {CASE_STUDY_VERIFY.weeks.map((w) => (
                    <div key={w.week} className="py-3">
                      <p className="text-sm font-bold text-[#0B254E]">{w.week}</p>
                      <p className="text-xs text-slate-700 mt-1">{w.content}</p>
                      <p className="text-xs text-slate-500 mt-0.5">الغرض: {w.goal}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h3 className="text-lg font-bold font-cairo text-[#0B254E]">الميزانية التقديرية (ريال يمني)</h3>
                <div className="divide-y divide-slate-100">
                  {CASE_STUDY_VERIFY.budgetYER.map((b) => (
                    <div key={b.item} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="text-slate-700">{b.item}</span>
                      <span className="font-mono tabular-nums font-semibold text-[#0B254E]">
                        {b.amount.toLocaleString('en-US')}
                      </span>
                    </div>
                  ))}
                  <div className="pt-3 flex items-center justify-between text-base font-bold text-[#0B254E]">
                    <span>الإجمالي التقديري</span>
                    <span className="font-mono tabular-nums text-[#0066B3]">
                      {CASE_STUDY_VERIFY.totalBudget.toLocaleString('en-US')} ر.ي
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-bold font-cairo text-[#0B254E]">النتائج الافتراضية ومؤشرات الأداء</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead className="border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="py-3 px-2 font-semibold">المؤشر</th>
                      <th className="py-3 px-2 font-semibold">المستهدف</th>
                      <th className="py-3 px-2 font-semibold">النتيجة الافتراضية</th>
                      <th className="py-3 px-2 font-semibold">قراءة النتيجة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {CASE_STUDY_VERIFY.kpis.map((k) => (
                      <tr key={k.metric}>
                        <td className="py-3 px-2 font-semibold text-[#0B254E]">{k.metric}</td>
                        <td className="py-3 px-2 font-mono tabular-nums text-slate-600">{k.target}</td>
                        <td className="py-3 px-2 font-mono tabular-nums text-[#0066B3] font-semibold">{k.actual}</td>
                        <td className="py-3 px-2 text-slate-600">{k.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h3 className="text-lg font-bold font-cairo text-[#0B254E]">ملحق أسئلة القياس القبلي والبعدي</h3>
              <ol className="list-decimal pr-5 space-y-2 text-sm text-slate-700">
                {CASE_STUDY_VERIFY.surveyQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {/* 6. Monitoring Reports */}
        {activeTab === 'reports' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MONITORING_REPORTS.map((r) => (
              <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div>
                  <p className="text-xs text-slate-500">{r.period}</p>
                  <h2 className="text-base font-bold font-cairo text-[#0B254E] mt-1">{r.title}</h2>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-emerald-700 font-semibold">إيجابي</span>
                    <span className="font-mono tabular-nums">{r.sentiment.positive}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#16A34A]" style={{ width: `${r.sentiment.positive}%` }} />
                  </div>
                  <div className="flex justify-between">
                    <span className="text-amber-700 font-semibold">محايد</span>
                    <span className="font-mono tabular-nums">{r.sentiment.neutral}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#D97706]" style={{ width: `${r.sentiment.neutral}%` }} />
                  </div>
                  <div className="flex justify-between">
                    <span className="text-rose-700 font-semibold">سلبي</span>
                    <span className="font-mono tabular-nums">{r.sentiment.negative}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#DC2626]" style={{ width: `${r.sentiment.negative}%` }} />
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{r.summary}</p>
                <p className="text-xs font-semibold text-[#0B254E] pt-3 border-t border-slate-100">
                  التوصية: {r.recommendation}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>

      <PortalFooter />
    </div>
  );
}

export default function ProfessionalPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F8FC]" />}>
      <ProfessionalContent />
    </Suspense>
  );
}
