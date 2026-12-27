import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getGeminiClient, GEMINI_MODEL, extractGeminiErrorMessage } from '@/lib/gemini';

const BodySchema = z.object({
  mode: z.enum(['cv_review', 'interview_coach']),
  prompt: z.string().min(4).max(5000),
  targetRole: z.string().max(160).optional().default('أخصائي علاقات عامة'),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'يرجى إدخال نص كافٍ للتقييم.' }, { status: 400 });
    }

    const ai = getGeminiClient();
    const systemInstruction =
      parsed.data.mode === 'cv_review'
        ? `أنت مستشارة توظيف لخريجات وخريجي الإعلام والعلاقات العامة في منصة بوصلة. راجع السيرة الذاتية للوظيفة المستهدفة (${parsed.data.targetRole}) وقدم: 1) نقاط القوة. 2) الجوانب القابلة للتحسين. 3) 3 اقتراحات صياغة مهنية جاهزة. 4) مهارات يُنصح بإبرازها.`
        : `أنت مدربة مقابلات عمل لتخصص العلاقات العامة. قيّم إجابة المرشح للسؤال المطروح بوضوح ولطف مهني: 1) مدى قوة الإجابة. 2) النقاط الناقصة. 3) نسخة محسّنة مقترحة باستخدام أسلوب STAR أو المراجع المهنية (AMEC/PESO/PRSA).`;

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: parsed.data.prompt,
      system_instruction: systemInstruction,
      store: false,
    });

    const feedback = interaction.output_text?.trim();
    if (!feedback) {
      return NextResponse.json({ error: 'تعذّر توليد الملاحظات.' }, { status: 502 });
    }
    return NextResponse.json({ feedback });
  } catch (err) {
    const { status, message } = extractGeminiErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
