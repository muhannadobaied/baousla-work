'use client';

import React, { useState } from 'react';
import PortalHeader from '@/components/layout/PortalHeader';
import PortalFooter from '@/components/layout/PortalFooter';
import {
  SKILLS_20,
  SAMPLE_JOBS_15,
  INTERVIEW_QUESTIONS_10,
  LEARNING_PATHS,
  SAMPLE_CV_FERIAL,
} from '@/lib/data/careers';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useToast } from '@/components/ui/Toast';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { Sparkles, Loader2, Save, Printer, Search } from 'lucide-react';

type TabKey = 'skills' | 'jobs' | 'cv' | 'interviews' | 'paths';

export default function CareersPage() {
  const [tab, setTab] = useState<TabKey>('skills');
  const [skillFilter, setSkillFilter] = useState<'all' | 'technical' | 'soft'>('all');
  const [jobLevel, setJobLevel] = useState<'all' | 'مبتدئ' | 'متوسط' | 'قيادي'>('all');
  const [search, setSearch] = useState('');

  // CV Builder state
  const [cv, setCv] = useState(SAMPLE_CV_FERIAL);
  const [targetRole, setTargetRole] = useState('أخصائي علاقات عامة');
  const [cvFeedback, setCvFeedback] = useState('');
  const [cvBusy, setCvBusy] = useState(false);

  // Interview Coach state
  const [selectedQ, setSelectedQ] = useState(INTERVIEW_QUESTIONS_10[0]);
  const [myAnswer, setMyAnswer] = useState('');
  const [coachFeedback, setCoachFeedback] = useState('');
  const [coachBusy, setCoachBusy] = useState(false);

  const { user, signInWithGoogle } = useFirebase();
  const { showToast } = useToast();

  const filteredSkills = SKILLS_20.filter(
    (s) =>
      (skillFilter === 'all' || s.category === skillFilter) &&
      (!search || s.title.includes(search) || s.explanation.includes(search))
  );

  const filteredJobs = SAMPLE_JOBS_15.filter(
    (j) =>
      (jobLevel === 'all' || j.level === jobLevel) &&
      (!search || j.title.includes(search) || j.summary.includes(search))
  );

  const handleCvReview = async () => {
    setCvBusy(true);
    try {
      const prompt = `الاسم: ${cv.fullName}\nالمسمى: ${cv.headline}\nالتعليم: ${cv.education}\nالخبرات: ${cv.experience}\nالمهارات: ${cv.skills}\nالدورات: ${cv.courses}\nاللغات: ${cv.languages}`;
      const res = await fetch('/api/ai/career', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'cv_review', prompt, targetRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'تعذّر فحص السيرة الذاتية', 'error');
        return;
      }
      setCvFeedback(data.feedback);
      showToast('تم تقييم السيرة الذاتية عبر Gemini', 'success');
    } catch {
      showToast('تعذّر الاتصال بخدمة Gemini', 'error');
    } finally {
      setCvBusy(false);
    }
  };

  const handleSaveCv = async () => {
    if (!user) {
      showToast('يرجى تسجيل الدخول لحفظ سيرتك الذاتية بشكل خاص وآمن', 'info');
      try {
        await signInWithGoogle();
      } catch {
        return;
      }
      return;
    }
    try {
      await addDoc(collection(db, 'resumes'), {
        ownerId: user.uid,
        fullName: cv.fullName.slice(0, 120),
        headline: cv.headline.slice(0, 140),
        location: cv.location.slice(0, 120),
        phone: cv.phone.slice(0, 40),
        education: cv.education.slice(0, 1000),
        experience: cv.experience.slice(0, 2500),
        skills: cv.skills.slice(0, 1000),
        courses: cv.courses.slice(0, 1500),
        languages: cv.languages.slice(0, 400),
        aiFeedback: cvFeedback.slice(0, 5000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('تم حفظ سيرتك الذاتية في حسابك الخاص بنجاح', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'resumes');
    }
  };

  const handleInterviewCoach = async () => {
    if (!myAnswer.trim()) {
      showToast('اكتب إجابتك أولاً لتقييمها', 'error');
      return;
    }
    setCoachBusy(true);
    try {
      const res = await fetch('/api/ai/career', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'interview_coach',
          prompt: `السؤال: ${selectedQ.q}\nإجابة المرشح:\n${myAnswer}\n\nالإجابة المرجعية:\n${selectedQ.a}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'تعذّر تقييم الإجابة', 'error');
        return;
      }
      setCoachFeedback(data.feedback);
      showToast('تم توليد التوجيه التدريبي عبر Gemini', 'success');
    } catch {
      showToast('تعذّر الاتصال بخدمة Gemini', 'error');
    } finally {
      setCoachBusy(false);
    }
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'skills', label: 'خريطة المهارات (20)' },
    { key: 'jobs', label: 'بطاقات الوظائف (15)' },
    { key: 'cv', label: 'السيرة الذاتية الذكية' },
    { key: 'interviews', label: 'أسئلة المقابلات (10)' },
    { key: 'paths', label: 'مسارات التعلم (3)' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FC]">
      <PortalHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 no-print">
          <p className="text-xs font-semibold text-[#0066B3] mb-2">
            البوابة العامة · المجال الثالث · إدارة سوق العمل ومنسقة الجودة (فريال شرف عبيد)
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-cairo text-[#0B254E]">
            سوق العمل والجاهزية الوظيفية
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">
            جسر الخريجة من قاعة الدراسة إلى الوظيفة: 20 مهارة مطلوبة مع مراجعها، 15 بطاقة وظيفية، أداة سيرة ذاتية وفحص ذكي بـ Gemini، تدريب على المقابلات، و3 مسارات تعلم.
          </p>

          <div className="flex flex-wrap gap-1.5 mt-6 p-1.5 bg-[#F5F8FC] rounded-xl border border-slate-200 w-fit">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => { setTab(t.key); setSearch(''); }}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                  tab === t.key ? 'bg-[#0B254E] text-white' : 'text-slate-600 hover:text-[#0B254E]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1. Skills */}
        {tab === 'skills' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex gap-1.5 p-1 bg-white border border-slate-200 rounded-lg">
                {[
                  { k: 'all', l: 'الكل (20)' },
                  { k: 'technical', l: 'تقنية (10)' },
                  { k: 'soft', l: 'ناعمة (10)' },
                ].map((opt) => (
                  <button
                    key={opt.k}
                    onClick={() => setSkillFilter(opt.k as 'all' | 'technical' | 'soft')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      skillFilter === opt.k ? 'bg-[#0066B3] text-white' : 'text-slate-600'
                    }`}
                  >
                    {opt.l}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث في المهارات..."
                  className="w-full pr-10 pl-4 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredSkills.map((s) => (
                <div key={s.number} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
                  <p className="text-xs text-slate-500">
                    {s.category === 'technical' ? 'مهارة تقنية' : 'مهارة ناعمة'} · {s.enTitle}
                  </p>
                  <h2 className="text-base font-bold font-cairo text-[#0B254E]">
                    {s.title}
                  </h2>
                  <p className="text-xs text-slate-700 leading-relaxed">{s.explanation}</p>
                  <p className="text-xs text-[#0066B3] leading-relaxed">
                    <strong>لماذا يطلبها السوق:</strong> {s.whyNeeded}
                  </p>
                  <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                    المرجع: {s.reference}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. Jobs */}
        {tab === 'jobs' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex gap-1.5 p-1 bg-white border border-slate-200 rounded-lg">
                {(['all', 'مبتدئ', 'متوسط', 'قيادي'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setJobLevel(lvl)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      jobLevel === lvl ? 'bg-[#0066B3] text-white' : 'text-slate-600'
                    }`}
                  >
                    {lvl === 'all' ? 'الكل (15)' : lvl}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث عن مسمى وظيفي..."
                  className="w-full pr-10 pl-4 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredJobs.map((job) => (
                <div key={job.id} className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">{job.level} · {job.sector}</p>
                    <h2 className="text-base font-bold font-cairo text-[#0B254E]">{job.title}</h2>
                    <p className="text-xs text-slate-600 leading-relaxed">{job.summary}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-xs text-slate-700">
                      <strong>المهارات:</strong> {job.skills.join(' · ')}
                    </p>
                    <p className="text-[11px] text-[#0066B3]">المسار: {job.path}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. CV Builder */}
        {tab === 'cv' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 no-print">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold font-cairo text-[#0B254E]">بيانات السيرة الذاتية</h2>
                <button
                  onClick={() => setCv(SAMPLE_CV_FERIAL)}
                  className="text-xs text-[#0066B3] hover:underline cursor-pointer"
                >
                  تحميل نموذج فريال المرجعي
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input value={cv.fullName} onChange={(e) => setCv({ ...cv, fullName: e.target.value })} placeholder="الاسم الكامل" className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-[#F5F8FC]" />
                <input value={cv.headline} onChange={(e) => setCv({ ...cv, headline: e.target.value })} placeholder="المسمى المهني" className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-[#F5F8FC]" />
                <input value={cv.location} onChange={(e) => setCv({ ...cv, location: e.target.value })} placeholder="العنوان" className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-[#F5F8FC]" />
                <input value={cv.phone} onChange={(e) => setCv({ ...cv, phone: e.target.value })} placeholder="رقم الهاتف" className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-[#F5F8FC]" />
              </div>
              <input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="الوظيفة المستهدفة للتقييم" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-[#F5F8FC]" />
              <textarea rows={2} value={cv.education} onChange={(e) => setCv({ ...cv, education: e.target.value })} placeholder="التعليم" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-[#F5F8FC]" />
              <textarea rows={3} value={cv.experience} onChange={(e) => setCv({ ...cv, experience: e.target.value })} placeholder="الخبرات والمبادرات" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-[#F5F8FC]" />
              <textarea rows={2} value={cv.skills} onChange={(e) => setCv({ ...cv, skills: e.target.value })} placeholder="المهارات" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-[#F5F8FC]" />
              <textarea rows={2} value={cv.courses} onChange={(e) => setCv({ ...cv, courses: e.target.value })} placeholder="الدورات التدريبية" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-[#F5F8FC]" />
              <input value={cv.languages} onChange={(e) => setCv({ ...cv, languages: e.target.value })} placeholder="اللغات" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-[#F5F8FC]" />

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  onClick={() => void handleCvReview()}
                  disabled={cvBusy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0066B3] text-white text-xs font-bold hover:bg-[#0B254E] cursor-pointer disabled:opacity-60"
                >
                  {cvBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#FFB82B]" />}
                  <span>فحص وتحسين السيرة بـ Gemini</span>
                </button>
                <button
                  onClick={() => void handleSaveCv()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B254E] text-white text-xs font-bold cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ خاص</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-[#0B254E] text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-5">
                <div className="border-b border-slate-200 pb-4">
                  <h3 className="text-2xl font-extrabold font-cairo text-[#0B254E]">{cv.fullName}</h3>
                  <p className="text-sm font-semibold text-[#0066B3] mt-0.5">{cv.headline}</p>
                  <p className="text-xs text-slate-500 mt-2">{cv.location} · {cv.phone}</p>
                </div>
                <div className="space-y-4 text-xs leading-relaxed">
                  <div>
                    <h4 className="font-bold text-[#0B254E] mb-1">التعليم</h4>
                    <p className="text-slate-700">{cv.education}</p>
                  </div>
                  <div>
                    <h4 className="font-bold text-[#0B254E] mb-1">الخبرات والمبادرات</h4>
                    <p className="text-slate-700">{cv.experience}</p>
                  </div>
                  <div>
                    <h4 className="font-bold text-[#0B254E] mb-1">المهارات</h4>
                    <p className="text-slate-700">{cv.skills}</p>
                  </div>
                  <div>
                    <h4 className="font-bold text-[#0B254E] mb-1">الدورات التدريبية</h4>
                    <p className="text-slate-700">{cv.courses}</p>
                  </div>
                  <div>
                    <h4 className="font-bold text-[#0B254E] mb-1">اللغات</h4>
                    <p className="text-slate-700">{cv.languages}</p>
                  </div>
                </div>
              </div>

              {cvFeedback && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap no-print">
                  <p className="font-bold text-[#0066B3] mb-2">ملاحظات Gemini لتحسين السيرة الذاتية</p>
                  {cvFeedback}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. Interviews */}
        {tab === 'interviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-3 space-y-1">
              {INTERVIEW_QUESTIONS_10.map((item) => (
                <button
                  key={item.number}
                  onClick={() => {
                    setSelectedQ(item);
                    setCoachFeedback('');
                    setMyAnswer('');
                  }}
                  className={`w-full text-right px-3.5 py-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    selectedQ.number === item.number
                      ? 'bg-[#0B254E] text-white'
                      : 'text-slate-700 hover:bg-[#F5F8FC]'
                  }`}
                >
                  <span className="font-mono ml-2 tabular-nums">{item.number}.</span>
                  {item.q}
                </button>
              ))}
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div>
                <p className="text-xs text-slate-500">السؤال {selectedQ.number} · المرجع: {selectedQ.ref}</p>
                <h2 className="text-xl font-bold font-cairo text-[#0B254E] mt-1">{selectedQ.q}</h2>
              </div>

              <div className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200">
                <p className="text-xs font-bold text-[#0066B3] mb-1">الإجابة النموذجية</p>
                <p className="text-sm text-slate-700 leading-relaxed">{selectedQ.a}</p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold text-[#0B254E]">
                  تدرّب الآن: اكتب إجابتك وليقيّمها Gemini
                </label>
                <textarea
                  rows={4}
                  value={myAnswer}
                  onChange={(e) => setMyAnswer(e.target.value)}
                  placeholder="اكتب كيف ستجيب على هذا السؤال في المقابلة..."
                  className="w-full p-3 rounded-lg border border-slate-200 text-xs bg-[#F5F8FC]"
                />
                <button
                  onClick={() => void handleInterviewCoach()}
                  disabled={coachBusy}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B254E] text-white text-xs font-bold hover:bg-[#0066B3] cursor-pointer disabled:opacity-60"
                >
                  {coachBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#FFB82B]" />}
                  <span>تقييم إجابتي بـ Gemini</span>
                </button>
              </div>

              {coachFeedback && (
                <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                  <p className="font-bold text-[#0066B3] mb-1">ملاحظات مدرب المقابلات</p>
                  {coachFeedback}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. Learning Paths */}
        {tab === 'paths' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {LEARNING_PATHS.map((p) => (
              <div key={p.level} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#0066B3]">{p.subtitle}</p>
                  <h2 className="text-xl font-bold font-cairo text-[#0B254E] mt-1">{p.level}</h2>
                </div>
                <div className="space-y-3 divide-y divide-slate-100">
                  {p.courses.map((c) => (
                    <div key={c.title} className="pt-3 first:pt-0">
                      <p className="text-xs text-slate-500">منصة {c.platform}</p>
                      <h3 className="text-sm font-bold text-[#0B254E] mt-0.5">{c.title}</h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{c.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <PortalFooter />
    </div>
  );
}
