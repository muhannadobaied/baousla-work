import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getGeminiClient, GEMINI_MODEL, extractGeminiErrorMessage } from '@/lib/gemini';

const BodySchema = z.object({
  title: z.string().min(2).max(200),
  category: z.string().min(1).max(120),
  severity: z.string().max(40).default('high'),
  summary: z.string().min(4).max(4000),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'يرجى تزويد تفاصيل الأزمة بشكل واضح.' }, { status: 400 });
    }

    const { title, category, severity, summary } = parsed.data;
    const ai = getGeminiClient();

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: `عنوان الأزمة: ${title}\nالتصنيف: ${category}\nالخطورة: ${severity}\nملخص الموقف:\n${summary}`,
      system_instruction: [
        'أنت مستشار الأزمات في منصة بوصلة (BOUSLA) المستند إلى مكتبة الأزمات المكونة من 10 مجالات ومنهجية Coombs وPRSA.',
        'قدم استشارة مهنية منظمة بالعربية تشمل:',
        '1) ملخص الموقف وتحديد ما هو مؤكد وما هو قيد التحقق.',
        '2) مسودة بيان أولي متزن وسريع (دون اختلاق أرقام أو أسماء أو وعود غير مؤكدة).',
        '3) أبرز 4 أسئلة متوقعة من الصحفيين مع إرشاد للإجابة الآمنة.',
        '4) خطة استجابة مرحلية (الاستجابة الفورية 0-2 ساعة، الاحتواء 2-24 ساعة، استعادة الثقة).',
        '5) قائمة تحقق عملية للمراجعة القانونية والتنفيذية قبل أي تصريح.',
        'ذكّر دائماً في النهاية أن هذه مسودة تتطلب اعتماد المتحدث الرسمي والإدارة العليا.',
      ].join('\n'),
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      return NextResponse.json({ error: 'تعذّر توليد استشارة الأزمة.' }, { status: 502 });
    }
    return NextResponse.json({ advisory: text });
  } catch (err) {
    const { status, message } = extractGeminiErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
