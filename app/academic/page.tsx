'use client';

import React, { useState } from 'react';
import PortalHeader from '@/components/layout/PortalHeader';
import PortalFooter from '@/components/layout/PortalFooter';
import {
  ACADEMIC_COURSES,
  GLOSSARY_50_TERMS,
  GRADUATION_GUIDE,
  type CourseItem,
} from '@/lib/data/academic';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { Search, Sparkles, Loader2, CheckCircle2 } from 'lucide-react';

interface GeneratedQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export default function AcademicPage() {
  const [tab, setTab] = useState<'courses' | 'glossary' | 'guide'>('courses');
  const [search, setSearch] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<CourseItem>(ACADEMIC_COURSES[0]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [aiSummary, setAiSummary] = useState('');
  const [aiQuestions, setAiQuestions] = useState<GeneratedQuestion[]>([]);
  const [aiLoading, setAiLoading] = useState<'summary' | 'quiz' | null>(null);

  const { user } = useFirebase();
  const { showToast } = useToast();

  const filteredCourses = ACADEMIC_COURSES.filter(
    (c) => !search || c.title.includes(search) || c.description.includes(search)
  );

  const filteredTerms = GLOSSARY_50_TERMS.filter(
    (t) =>
      !search ||
      t.ar.includes(search) ||
      t.en.toLowerCase().includes(search.toLowerCase()) ||
      t.definition.includes(search)
  );

  const handleSaveQuizScore = async (quizList: { correctIndex: number }[]) => {
    const score = quizList.reduce(
      (acc, q, i) => (answers[i] === q.correctIndex ? acc + 1 : acc),
      0
    );
    showToast(`نتيجتك: ${score} من ${quizList.length}`, 'success');

    if (user) {
      try {
        await addDoc(collection(db, 'quizAttempts'), {
          ownerId: user.uid,
          courseTitle: selectedCourse.title.slice(0, 180),
          score,
          total: quizList.length,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'quizAttempts');
      }
    }
  };

  const runAiAcademic = async (mode: 'quiz' | 'summarize') => {
    setAiLoading(mode === 'summarize' ? 'summary' : 'quiz');
    try {
      const res = await fetch('/api/ai/academic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          courseTitle: selectedCourse.title,
          content: `${selectedCourse.description}\nالمفاهيم الأساسية: ${selectedCourse.concepts.join('، ')}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'تعذّر الطلب من Gemini', 'error');
        return;
      }
      if (mode === 'summarize') {
        setAiSummary(data.summary);
        showToast('تم إعداد الملخص الدراسي بـ Gemini', 'success');
      } else {
        setAiQuestions(data.questions || []);
        setAnswers({});
        showToast('تم توليد أسئلة تدريبية جديدة بـ Gemini', 'success');
      }
    } catch {
      showToast('تعذّر الاتصال بخدمة Gemini', 'error');
    } finally {
      setAiLoading(null);
    }
  };

  const activeQuiz = aiQuestions.length > 0 ? aiQuestions : selectedCourse.quiz;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FC]">
      <PortalHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <p className="text-xs font-semibold text-[#0066B3] mb-2">
            البوابة العامة · المجال الثاني · الإدارة الأكاديمية (روان المدومي)
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-cairo text-[#0B254E]">
            المجال الأكاديمي ودليل المقررات
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">
            دليل مقررات قسم الإعلام والعلاقات العامة مع مفاهيمها الأساسية ومراجعها، واختبارات ذاتية مدعومة بـ Gemini، وقاموس 50 مصطلحاً (عربي–إنجليزي)، ودليل مشروع التخرج.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-4 mt-6">
            <div className="flex gap-1.5 p-1.5 bg-[#F5F8FC] rounded-xl border border-slate-200">
              <button
                onClick={() => { setTab('courses'); setSearch(''); }}
                className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                  tab === 'courses' ? 'bg-[#0B254E] text-white' : 'text-slate-600 hover:text-[#0B254E]'
                }`}
              >
                المقررات ({ACADEMIC_COURSES.length})
              </button>
              <button
                onClick={() => { setTab('glossary'); setSearch(''); }}
                className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                  tab === 'glossary' ? 'bg-[#0B254E] text-white' : 'text-slate-600 hover:text-[#0B254E]'
                }`}
              >
                قاموس المصطلحات (50)
              </button>
              <button
                onClick={() => setTab('guide')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                  tab === 'guide' ? 'bg-[#0B254E] text-white' : 'text-slate-600 hover:text-[#0B254E]'
                }`}
              >
                دليل مشروع التخرج
              </button>
            </div>

            {tab !== 'guide' && (
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tab === 'courses' ? 'ابحث في المقررات...' : 'ابحث بالعربية أو الإنجليزية...'}
                  className="w-full pr-10 pl-4 py-2 rounded-lg border border-slate-200 bg-[#F5F8FC] text-xs focus:outline-none focus:border-[#0066B3]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Courses Tab */}
        {tab === 'courses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-3 space-y-1 max-h-[680px] overflow-y-auto">
              {filteredCourses.map((course, idx) => (
                <button
                  key={course.id}
                  onClick={() => {
                    setSelectedCourse(course);
                    setAnswers({});
                    setAiSummary('');
                    setAiQuestions([]);
                  }}
                  className={`w-full text-right px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCourse.id === course.id
                      ? 'bg-[#0B254E] text-white'
                      : 'text-slate-700 hover:bg-[#F5F8FC]'
                  }`}
                >
                  <span className="font-mono tabular-nums ml-2">{idx + 1}.</span>
                  {course.title}
                </button>
              ))}
            </div>

            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div>
                  <h2 className="text-2xl font-bold font-cairo text-[#0B254E]">{selectedCourse.title}</h2>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{selectedCourse.description}</p>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-[#0066B3] mb-2">أهم المفاهيم الأساسية</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                    {selectedCourse.concepts.map((c, i) => (
                      <li key={i} className="px-3 py-2 bg-[#F5F8FC] rounded-lg border border-slate-100">
                        {i + 1}. {c}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-[#0B254E] mb-2">المصادر والمراجع المقترحة</h3>
                  <ul className="space-y-1 text-xs text-slate-600 list-disc pr-4">
                    {selectedCourse.references.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => void runAiAcademic('summarize')}
                    disabled={aiLoading !== null}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0066B3] text-white text-xs font-bold hover:bg-[#0B254E] cursor-pointer disabled:opacity-60"
                  >
                    {aiLoading === 'summary' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#FFB82B]" />}
                    <span>تلخيص المقرر بـ Gemini</span>
                  </button>
                  <button
                    onClick={() => void runAiAcademic('quiz')}
                    disabled={aiLoading !== null}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-[#0B254E] text-xs font-bold hover:border-[#0066B3] cursor-pointer disabled:opacity-60"
                  >
                    {aiLoading === 'quiz' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#0066B3]" />}
                    <span>توليد أسئلة مراجعة جديدة بـ Gemini</span>
                  </button>
                </div>

                {aiSummary && (
                  <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                    <p className="font-bold text-[#0066B3] mb-2">ملخص Gemini الدراسي (للمراجعة)</p>
                    {aiSummary}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold font-cairo text-[#0B254E]">
                    اختبر نفسك {aiQuestions.length > 0 ? '(مولّد بـ Gemini)' : ''}
                  </h3>
                  {aiQuestions.length > 0 && (
                    <button
                      onClick={() => { setAiQuestions([]); setAnswers({}); }}
                      className="text-xs text-[#0066B3] hover:underline cursor-pointer"
                    >
                      العودة لأسئلة المقرر الأساسية
                    </button>
                  )}
                </div>

                {activeQuiz.map((q, qIdx) => (
                  <div key={qIdx} className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-100 space-y-2.5">
                    <p className="text-sm font-semibold text-[#0B254E]">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oIdx) => {
                        const picked = answers[qIdx] === oIdx;
                        return (
                          <button
                            key={oIdx}
                            onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                            className={`w-full text-right px-3.5 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                              picked
                                ? 'bg-[#0B254E] text-white border-[#0B254E]'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-[#0066B3]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <button
                  onClick={() => void handleSaveQuizScore(activeQuiz)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B254E] text-white text-xs font-bold hover:bg-[#0066B3] cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#FFB82B]" />
                  <span>تصحيح الإجابات وحفظ النتيجة</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Glossary Tab */}
        {tab === 'glossary' && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-[#0B254E] text-white text-xs">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">#</th>
                    <th className="py-3.5 px-4 font-semibold">المصطلح العربي</th>
                    <th className="py-3.5 px-4 font-semibold">المصطلح الإنجليزي</th>
                    <th className="py-3.5 px-4 font-semibold">الشرح المبسط</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTerms.map((t) => (
                    <tr key={t.number} className="hover:bg-[#F5F8FC]">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500">{t.number}</td>
                      <td className="py-3 px-4 font-bold text-[#0B254E] whitespace-nowrap">{t.ar}</td>
                      <td className="py-3 px-4 font-mono text-xs text-[#0066B3] whitespace-nowrap" dir="ltr">{t.en}</td>
                      <td className="py-3 px-4 text-xs text-slate-600 leading-relaxed">{t.definition}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Graduation Guide Tab */}
        {tab === 'guide' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs text-[#0066B3] font-semibold">{GRADUATION_GUIDE.subtitle}</p>
              <h2 className="text-2xl font-extrabold font-cairo text-[#0B254E] mt-1">{GRADUATION_GUIDE.title}</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {GRADUATION_GUIDE.highlights.map((h) => (
                <div key={h.label} className="p-5 rounded-xl bg-[#F5F8FC] border border-slate-200 space-y-1.5">
                  <h3 className="text-sm font-bold font-cairo text-[#0B254E]">{h.label}</h3>
                  <p className="text-xs text-slate-700 leading-relaxed">{h.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <PortalFooter />
    </div>
  );
}
