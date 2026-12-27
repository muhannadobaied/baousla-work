import { apiGet, apiPost } from './client';
import { mockAnalyticsData } from '../mock-data/analytics';
import { AnalyticsData, CampaignItem, ReportItem } from '@/types/analytics';

let localAnalytics: AnalyticsData = { ...mockAnalyticsData };

export async function getAnalyticsData(): Promise<AnalyticsData> {
  return apiGet(() => ({ ...localAnalytics }));
}

export async function createReport(data: {
  title: string;
  type: ReportItem['type'];
  period: string;
}): Promise<ReportItem> {
  return apiPost(() => {
    const newReport: ReportItem = {
      id: `rep-${Date.now()}`,
      title: data.title,
      type: data.type,
      status: 'جاهز',
      period: data.period || 'الأسبوع الحالي',
      createdAt: 'اليوم',
      narrative:
        'أظهر التقرير المُنشأ حديثاً استقراراً ملحوظاً في المؤشرات الإعلامية العامة، حيث تجاوزت التغطيات الصحفية الأهداف المستهدفة بنسبة 15%. أسهمت الردود السريعة والتنسيق الدائم مع وسائل الإعلام في تحسين الانطباع العام ورفع السمعة إلى 89%. نوصي بالاستمرار في استراتيجية التواصل المباشر ونشر البيانات الصحفية التفاعلية بصورة دورية.',
      kpis: [
        { label: 'إجمالي التغطيات', value: '290', change: '+12%' },
        { label: 'مؤشر السمعة', value: '89%', change: '+4%' },
        { label: 'الوصول الإعلامي', value: '3.5M', change: '+18%' },
        { label: 'نسبة التفاعل', value: '41%', change: '+5%' },
        { label: 'البيانات الصحفية', value: '5', change: '+1' },
        { label: 'التذاكر المعالجة', value: '32', change: '+10%' },
        { label: 'متوسط الاستجابة', value: '4.0h', change: '-1.0h' },
        { label: 'عائد ROI المقدر', value: '1 : 5.5', change: '+0.5' },
      ],
      miniCoverage: [
        { label: 'فترة 1', val: 80 },
        { label: 'فترة 2', val: 140 },
        { label: 'فترة 3', val: 210 },
        { label: 'فترة 4', val: 290 },
      ],
      miniSentiment: [
        { label: 'إيجابي', val: 89 },
        { label: 'محايد', val: 8 },
        { label: 'سلبي', val: 3 },
      ],
    };

    localAnalytics.reports = [newReport, ...localAnalytics.reports];
    return newReport;
  });
}

export async function generateReportNarrative(reportId: string): Promise<ReportItem> {
  return apiPost(() => {
    const report = localAnalytics.reports.find((r) => r.id === reportId);
    if (!report) throw new Error('التقرير غير موجود');

    report.status = 'جاهز';
    report.narrative =
      'تم إعادة توليد السرد الذكي للتقرير بنجاح: أسفر التحليل المتقدم للإشارات الإعلامية عن تفوق استراتيجية التواصل لهذا التقرير، حيث تكللت الحملات الإعلامية الموازية بنجاح مبهر حقق زيادة قدرها 25% في معدلات التفاعل والانتشار، مع السيطرة الكاملة على الشكوى والاستفسارات الصحفية خلال أوقات القياسية.';
    return { ...report };
  });
}

export async function createCampaign(data: {
  name: string;
  goal: string;
  period: string;
  budget: string;
}): Promise<CampaignItem> {
  return apiPost(() => {
    const newCmp: CampaignItem = {
      id: `cmp-${Date.now()}`,
      name: data.name,
      goal: data.goal,
      period: data.period || 'الشهر الحالي',
      budget: data.budget || '50,000 ر.س',
      status: 'نشطة',
      progress: 15,
      reach: '1.2M',
      roiRatio: '1 : 5.0',
      roiPercentage: '400%',
      objectives: [
        'نشر 5 بيانات صحفية تفاعلية',
        'تخصيص لقاء صحفي حادي مع المتحدث الرسمي',
        'وصول المنصات التفاعلية إلى 1,200,000 مستخدم',
      ],
    };

    localAnalytics.campaigns = [newCmp, ...localAnalytics.campaigns];
    return newCmp;
  });
}
