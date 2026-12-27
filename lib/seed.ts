'use client';

import {
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, WORKSPACE_ID } from './firebase';
import { DEFAULT_DEPARTMENTS } from './data/departments-and-reputation';
import { logAuditAction } from './audit';
import type { UserProfile } from './types-bousla';

export async function isWorkspaceSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'systemMeta', 'seedStatus'));
    return snap.exists() && snap.data()?.seeded === true;
  } catch {
    return false;
  }
}

export async function seedBouslaWorkspace(adminProfile: UserProfile): Promise<{
  departments: number;
  records: number;
}> {
  const ownerId = adminProfile.uid;
  const authorName = (adminProfile.displayName || 'إدارة بوصلة').slice(0, 120);

  // 1. Seed the 5 editable departments with real PDF team names
  for (const dept of DEFAULT_DEPARTMENTS) {
    await setDoc(doc(db, 'departments', dept.id), {
      id: dept.id,
      code: dept.code || '',
      name: dept.name,
      subtitle: dept.subtitle || '',
      leadName: dept.leadName,
      leadRole: dept.leadRole || '',
      supervisorName: dept.supervisorName,
      domain: dept.domain,
      deliverablesSummary: dept.deliverablesSummary || '',
      updatedAt: serverTimestamp(),
      updatedBy: ownerId,
    });
  }

  let records = 0;

  // 2. Press Releases (realistic Arabic virtual campaign "تحقّق قبل أن تشارك")
  const pressSeeds = [
    {
      title: 'إطلاق الحملة التوعوية الرقمية «تحقّق قبل أن تشارك» لطلاب الجامعات',
      sector: 'تعليم وتوعية رقمية',
      content:
        'أطلق فريق مبادرة «تحقّق قبل أن تشارك» (مثال تطبيقي افتراضي) حملته التوعوية الموجهة لطلاب الجامعات والشباب، بهدف تعزيز مهارات فحص المصدر ومراجعة التاريخ والسياق قبل إعادة نشر الأخبار عبر منصات التواصل الاجتماعي.\n\nوتمتد الحملة على أربعة أسابيع وتشمل سلسلة مواد بصرية وورشة تفاعلية تطبيقية وقياساً قبلياً وبعدياً لأثر المعرفة.',
      spokesperson: 'مسؤولة المحتوى والحملات (بانتظار الاعتماد الرسمي)',
      status: 'approved',
      reachCount: 22500,
      openRate: 38.5,
      aiGenerated: false,
      reviewNote: 'معتمد نموذجياً لأغراض العرض الأكاديمي.',
    },
    {
      title: 'مسودة: إعلان نتائج الاستطلاع القبلي لوعي الشباب بمخاطر الأخبار المضللة',
      sector: 'بحوث وإعلام',
      content:
        'تُعد هذه المسودة لإرفاق نتائج القياس القبلي فور اكتمال جمع الاستبانات المعتمدة من العينة المستهدفة. يُرجى عدم إدراج أي نسب أو أرقام قبل مطابقتها مع ملف التحليل الرسمي وموافقة المشرف.',
      spokesperson: 'فريق القياس والتقييم',
      status: 'pending_review',
      reachCount: 0,
      openRate: 0,
      aiGenerated: true,
    },
    {
      title: 'دعوة صحفية: تغطية الجلسة التفاعلية «كيف نتحقّق من الخبر في دقيقة؟»',
      sector: 'فعاليات جامعية',
      content:
        'يتشرف فريق المبادرة بدعوة الزملاء الصحفيين والإعلاميين لحضور وتغطية الجلسة التطبيقية المفتوحة حول أدوات التحقق الرقمي من الصور والمصادر. يُستكمل الموعد والمكان النهائيان بعد التأكيد الرسمي للجهة المستضيفة.',
      spokesperson: 'منسق العلاقات الإعلامية',
      status: 'draft',
      reachCount: 0,
      openRate: 0,
      aiGenerated: true,
    },
  ];
  for (const item of pressSeeds) {
    await addDoc(collection(db, 'pressReleases'), {
      workspaceId: WORKSPACE_ID,
      ownerId,
      authorName,
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    records++;
  }

  // 3. Social Posts
  const socialSeeds = [
    {
      platform: 'Instagram',
      content: 'وصلك خبر مثير؟ توقف لحظة.. افحص المصدر وراجع التاريخ قبل أن تشارك. #تحقق_قبل_أن_تشارك',
      scheduledDate: '2026-12-28',
      campaign: 'تحقّق قبل أن تشارك',
      status: 'published',
      engagements: 420,
    },
    {
      platform: 'Facebook',
      content: 'ثلاث علامات تستدعي التحقق الفوري: غياب المصدر الأصلي، عنوان انفعالي مبالغ فيه، وتاريخ نشر غير واضح أو قديم.',
      scheduledDate: '2026-12-30',
      campaign: 'تحقّق قبل أن تشارك',
      status: 'scheduled',
      engagements: 0,
    },
    {
      platform: 'X',
      content: 'اختبر وعيك اليوم: ما أول خطوة تتخذها عند وصول خبر عاجل عبر مجموعات التواصل؟ شاركنا رأيك.',
      scheduledDate: '2027-01-02',
      campaign: 'تحقّق قبل أن تشارك',
      status: 'pending_review',
      engagements: 0,
    },
    {
      platform: 'LinkedIn',
      content: 'من القاعدة الأكاديمية إلى سوق العمل: كيف تساعد منصة بوصلة فرق العلاقات العامة العربية على تنظيم الرصد وصناعة المحتوى الموثوق.',
      scheduledDate: '2027-01-05',
      campaign: 'إطلاق بوصلة',
      status: 'draft',
      engagements: 0,
    },
  ];
  for (const item of socialSeeds) {
    await addDoc(collection(db, 'socialPosts'), {
      workspaceId: WORKSPACE_ID,
      ownerId,
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    records++;
  }

  // 4. Radar Mentions
  const radarSeeds = [
    {
      sourceName: 'منصة جامعية رقمية',
      channel: 'تواصل اجتماعي',
      text: 'مبادرة طلابية رائعة تشرح خطوات التحقق من الأخبار ببساطة ووضوح، فعلاً نحتاج هذا المحتوى يومياً.',
      sentiment: 'positive',
      riskLevel: 'low',
      dialectNote: 'فصحى معاصرة',
      aiSummary: 'تفاعل إيجابي يثني على وضوح المبادرة وفائدتها للطلبة.',
      recommendedAction: 'توجيه شكر لطيف وتشجيع مشاركة البطاقات التوعوية.',
      reach: 5400,
    },
    {
      sourceName: 'تعليقات متداولة',
      channel: 'تواصل اجتماعي',
      text: 'الموضوع مكرر شوي وما حسينا إن فيه أمثلة من الواقع المحلي قريبة منا.',
      sentiment: 'negative',
      riskLevel: 'medium',
      dialectNote: 'لهجة عربية محلية',
      aiSummary: 'انتقاد معتدل يشير لغياب أمثلة محلية قريبة من تجربة الجمهور.',
      recommendedAction: 'إعداد بطاقة أمثلة تطبيقية افتراضية قريبة من سياق الطلاب والرد باحترام.',
      reach: 1200,
    },
    {
      sourceName: 'بوابة أخبار التعليم',
      channel: 'إخباري إلكتروني',
      text: 'تستعد كلية الإعلام لاستعراض منصة بوصلة الذكية كمشروع تخرج يجمع بين المعرفة الأكاديمية وأدوات العلاقات العامة.',
      sentiment: 'neutral',
      riskLevel: 'low',
      dialectNote: 'فصحى إخبارية',
      aiSummary: 'تغطية خبرية متوازنة ومحايدة للمشروع.',
      recommendedAction: 'متابعة التغطية وإرسال الملف الصحفي المعتمد عند الطلب.',
      reach: 8900,
    },
    {
      sourceName: 'مجموعات طلابية',
      channel: 'تواصل اجتماعي',
      text: 'انتشر خبر غير مؤكد عن تأجيل موعد المناقشة وتسبب بارتباك واسع بين الطلبة في أكثر من قناة.',
      sentiment: 'negative',
      riskLevel: 'high',
      dialectNote: 'لهجة طلابية يومية',
      aiSummary: 'رصد شائعة عالية الخطورة قد تُربك الطلبة وتؤثر على الثقة بالمعلومات الرسمية.',
      recommendedAction: 'التحقق فوراً من الجهة الرسمية وإصدار توضيح مقتضب وموثق في قناة واحدة معتمدة.',
      reach: 14500,
    },
  ];
  for (const item of radarSeeds) {
    await addDoc(collection(db, 'radarMentions'), {
      workspaceId: WORKSPACE_ID,
      ownerId,
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    records++;
  }

  // 5. Journalists Directory (fictional/virtual names for demo)
  const journalistSeeds = [
    {
      name: 'ماجد السقاف (افتراضي)',
      outlet: 'بوابة الإعلام الجامعي',
      beat: 'التعليم العالي والتقنية',
      tier: 'A',
      contactChannel: 'press-demo@example.edu',
      relationshipScore: 88,
      notes: 'يهتم بالقصص التوعوية والمشاريع الطلابية المبتكرة.',
    },
    {
      name: 'ريم الحميري (افتراضي)',
      outlet: 'صحيفة المستقبل الرقمية',
      beat: 'التقنية والتحول الرقمي',
      tier: 'A',
      contactChannel: 'tech-demo@example.org',
      relationshipScore: 76,
      notes: 'تفضل البيانات الصحفية المدعومة بأرقام ورسوم بيانية.',
    },
    {
      name: 'طارق النعيمي (افتراضي)',
      outlet: 'إذاعة الشباب التعليمية',
      beat: 'المجتمع والشباب',
      tier: 'B',
      contactChannel: 'radio-demo@example.org',
      relationshipScore: 69,
      notes: 'مناسب للتغطيات المباشرة والحوارات الإذاعية القصيرة.',
    },
  ];
  for (const item of journalistSeeds) {
    await addDoc(collection(db, 'journalists'), {
      workspaceId: WORKSPACE_ID,
      ownerId,
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    records++;
  }

  // 6. Crises
  const crisisSeeds = [
    {
      title: 'شائعة تأجيل موعد جلسة مناقشة المشاريع الطلابية',
      category: 'أزمات الاتصال والإشاعات',
      severity: 'high',
      status: 'monitoring',
      spokesperson: 'رئيس القسم / المشرف المعتمد',
      situationSummary:
        'تم رصد تداول منشور غير مؤكد في مجموعات طلابية يزعم تأجيل موعد الفعالية، مما أثار تساؤلات متعددة دون صدور إعلان رسمي.',
      aiAdvisory:
        'مسودة توصية أولية: التحقق من المصدر الرسمي أولاً، ثم إصدار توضيح مختصر عبر القناة المعتمدة فقط وتثبيت الموعد المؤكد دون الدخول في جدال مع الحسابات الناقلة.',
      decisionsLog: '1. تفعيل الرصد المكثف للشائعة.\n2. التنسيق مع الإدارة لتأكيد الجدول الرسمي.',
    },
    {
      title: 'اختبار جاهزية: تسريب افتراضي لقائمة أسئلة استبيان قبل موعده',
      category: 'الأزمات الإلكترونية وتسريب البيانات',
      severity: 'medium',
      status: 'contained',
      spokesperson: 'فريق الجودة والأمان الرقمي',
      situationSummary:
        'سيناريو تدريبي يختبر سرعة التنسيق بين التقنية والاتصال عند انتشار رابط غير مخصص للنشر العام.',
      aiAdvisory:
        'إغلاق الرابط المتسرب، حفظ سجل الوصول الفني، وطمأنة المشاركين بأن البيانات الشخصية لم تتأثر بعد التأكد الفني.',
      decisionsLog: '1. تعطيل الرابط التجريبي.\n2. تحديث صلاحيات المشاركة.',
    },
  ];
  for (const item of crisisSeeds) {
    await addDoc(collection(db, 'crises'), {
      workspaceId: WORKSPACE_ID,
      ownerId,
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    records++;
  }

  // 7. Events
  const eventSeeds = [
    {
      title: 'يوم العرض والتجريب لمنصة بوصلة أمام المشرف والفريق',
      eventType: 'عرض تقديمي',
      date: '2026-12-27',
      location: 'قاعة كلية العلوم الإنسانية والاجتماعية',
      phase: 'live',
      expectedAttendees: 25,
      actualAttendees: 0,
      notes: 'مراجعة جميع الدوائر الخمس واختبار أدوات Gemini الحية وحفظ الملاحظات.',
    },
    {
      title: 'جلسة تفاعلية: كيف تتحقق من الخبر قبل مشاركته؟',
      eventType: 'ورشة توعوية',
      date: '2027-01-12',
      location: 'القاعة الكبرى (بعد التأكيد الرسمي)',
      phase: 'pre',
      expectedAttendees: 200,
      actualAttendees: 0,
      notes: 'تتطلب شاشة عرض، نموذج تسجيل حضور، وتطبيق استبيان قبلي وبعدي.',
    },
  ];
  for (const item of eventSeeds) {
    await addDoc(collection(db, 'events'), {
      workspaceId: WORKSPACE_ID,
      ownerId,
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    records++;
  }

  // 8. Tickets
  const ticketSeeds = [
    {
      requesterName: 'نورة القحطاني (طالبة)',
      organization: 'قسم الإعلام',
      subject: 'استفسار عن طريقة حفظ السيرة الذاتية وتصديرها',
      message: 'هل يمكنني حفظ سيرتي الذاتية داخل حسابي وتعديلها لاحقاً قبل طباعتها؟',
      priority: 'medium',
      status: 'open',
      aiSuggestedReply:
        'مسودة رد: أهلاً بكِ. نعم، يمكنكِ الدخول بحساب Google من صفحة سوق العمل وحفظ سيرتكِ الذاتية بخصوصية تامة وتعديلها أو طباعتها في أي وقت.',
    },
    {
      requesterName: 'خالد المري (إعلامي)',
      organization: 'منصة أخبار محلية (افتراضي)',
      subject: 'طلب نسخة من البيان الصحفي لحملة «تحقّق»',
      message: 'نرغب في الحصول على النسخة المعتمدة من البيان الصحفي والصور المرفقة لتغطية الحملة.',
      priority: 'high',
      status: 'in_progress',
      aiSuggestedReply:
        'مسودة رد: شكراً لاهتمامكم بالتغطية. يتم حالياً مراجعة النسخة النهائية من المسؤول الإعلامي، وسنوافيكم بالملف المعتمد فور استكمال التوقيع.',
    },
  ];
  for (const item of ticketSeeds) {
    await addDoc(collection(db, 'tickets'), {
      workspaceId: WORKSPACE_ID,
      ownerId,
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    records++;
  }

  // 9. Mark workspace as seeded
  await setDoc(doc(db, 'systemMeta', 'seedStatus'), {
    seeded: true,
    seededBy: ownerId,
    updatedAt: serverTimestamp(),
  });

  await logAuditAction(
    adminProfile,
    'تهيئة البيانات التجريبية الأولية لمنصة بوصلة',
    'systemMeta',
    `بذر 5 دوائر و${records} سجلاً تشغيلياً`
  );

  return { departments: DEFAULT_DEPARTMENTS.length, records };
}
