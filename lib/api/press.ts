import { mockPressReleases, mockMediaOutlets, mockDefaultImpactData, mockDefaultReviewComments } from '@/lib/mock-data/press';
import { PressRelease, PressStatus, MediaOutlet, PressCategory } from '@/types/press';

let pressStore: PressRelease[] = [...mockPressReleases];

export async function getPressReleases(): Promise<PressRelease[]> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return [...pressStore];
}

export async function searchPressReleases(query: string): Promise<{
  releases: PressRelease[];
  semanticSummary: string;
}> {
  await new Promise((resolve) => setTimeout(resolve, 250));
  const q = query.trim().toLowerCase();
  if (!q) {
    return {
      releases: [...pressStore],
      semanticSummary: '',
    };
  }

  const filtered = pressStore.filter(
    (pr) =>
      pr.title.toLowerCase().includes(q) ||
      pr.summary.toLowerCase().includes(q) ||
      pr.content.toLowerCase().includes(q) ||
      pr.category.toLowerCase().includes(q) ||
      pr.owner.toLowerCase().includes(q)
  );

  return {
    releases: filtered,
    semanticSummary: `نتائج البحث الدلالي: وجدنا ${filtered.length} منشورات ذات صلة ببحثك "${query}"`,
  };
}

export async function createPressRelease(newRelease: {
  title: string;
  subtitle: string;
  summary: string;
  content: string;
  category: PressCategory;
  publishDate: string;
  imageUrl?: string;
}): Promise<PressRelease> {
  await new Promise((resolve) => setTimeout(resolve, 200));

  const created: PressRelease = {
    id: `pr-${Date.now()}`,
    title: newRelease.title,
    subtitle: newRelease.subtitle || 'بيان صحفي جديد',
    summary: newRelease.summary,
    content: newRelease.content,
    category: newRelease.category,
    status: 'مسودة',
    publishDate: newRelease.publishDate || new Date().toISOString().split('T')[0],
    owner: 'سارة العتيبي',
    imageUrl: newRelease.imageUrl,
    reviewComments: [],
  };

  pressStore = [created, ...pressStore];
  return created;
}

export async function generateAIPressRelease(category: PressCategory, topic?: string): Promise<{
  title: string;
  subtitle: string;
  summary: string;
  content: string;
}> {
  // simulate 2-second AI generation
  await new Promise((resolve) => setTimeout(resolve, 2000));

  const sampleTitle = `شركة تقنية الرؤية تكشف رسمياً عن ${topic || 'حلول الاتصال الذكية ومبادرة 2026'}`;
  const sampleSubtitle = 'استراتيجية شاملة لتعزيز الكفاءة التشغيلية وتمكين التحول الرقمي بالأرض والميدان';
  const sampleSummary = 'تدشين حزمة من الابتكارات التقنية المعتمدة بمشاركة كبار المستشارين ووسائل الإعلام.';
  const sampleContent = `الرياض - بيان صحفي رسمي:

في إطار التزامها الدائم بريادة الابتكار وتوفير الحلول التقنية المتقدمة، أعلنت شركة "تقنية الرؤية" اليوم رسمياً عن ${topic || 'إطلاق أحدث حلولها الذكية المعززة بنظم الذكاء الاصطناعي العربي'}.

وتسعى الشركة من خلال هذا الإعلان إلى تقديم تجربة استثنائية للشركاء والمؤسسات الوطنية، وتوفير أداة فعالة تعزز سرعة الاستجابة والتواصل الجماهيري وفق أعلى معايير الأمان والجودة العالمية.

وأكد المتحدث الرسمي أن هذا الإنجاز يترجم الرؤية الاستراتيجية للشركة نحو بناء مستندات إعلامية رصينة قادرة على التأثير الإيجابي والانتشار الواسع.`;

  return {
    title: sampleTitle,
    subtitle: sampleSubtitle,
    summary: sampleSummary,
    content: sampleContent,
  };
}

export async function updatePressReleaseStatus(
  id: string,
  newStatus: PressStatus,
  reason?: string
): Promise<PressRelease | null> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  const index = pressStore.findIndex((p) => p.id === id);
  if (index === -1) return null;

  const item = pressStore[index];
  const updated: PressRelease = {
    ...item,
    status: newStatus,
    rejectionReason: reason || item.rejectionReason,
  };

  if (newStatus === 'معتمدة' && !updated.reviewComments?.length) {
    updated.reviewComments = mockDefaultReviewComments;
    updated.impactData = mockDefaultImpactData;
  }

  pressStore[index] = updated;
  return updated;
}

export async function distributePressRelease(id: string, mediaIds: string[]): Promise<PressRelease | null> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const index = pressStore.findIndex((p) => p.id === id);
  if (index === -1) return null;

  const item = pressStore[index];
  const selectedMediaNames = mockMediaOutlets
    .filter((m) => mediaIds.includes(m.id))
    .map((m) => m.name);

  const updated: PressRelease = {
    ...item,
    status: 'منشورة',
    sentCount: (item.sentCount || 0) + mediaIds.length * 50,
    journalistsCount: (item.journalistsCount || 0) + mediaIds.length * 40,
    distributedMedia: selectedMediaNames,
    impactData: mockDefaultImpactData,
  };

  pressStore[index] = updated;
  return updated;
}

export async function getMediaOutlets(): Promise<MediaOutlet[]> {
  await new Promise((resolve) => setTimeout(resolve, 100));
  return [...mockMediaOutlets];
}

export async function getPressStats() {
  await new Promise((resolve) => setTimeout(resolve, 150));
  const total = pressStore.length;
  const published = pressStore.filter((p) => p.status === 'منشورة').length;
  const scheduled = pressStore.filter((p) => p.status === 'مجدولة').length;
  const review = pressStore.filter((p) => p.status === 'مراجعة').length;

  const monthlyChart = [
    { month: 'مارس', published: 4, scheduled: 1 },
    { month: 'أبريل', published: 6, scheduled: 2 },
    { month: 'مايو', published: 5, scheduled: 1 },
    { month: 'يونيو', published: 8, scheduled: 3 },
    { month: 'يوليو', published: 10, scheduled: 4 },
    { month: 'أغسطس', published: 12, scheduled: 5 },
  ];

  return {
    total,
    published,
    scheduled,
    review,
    monthlyChart,
  };
}
