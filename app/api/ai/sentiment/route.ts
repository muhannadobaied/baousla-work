import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getGeminiClient, GEMINI_MODEL, extractGeminiErrorMessage } from '@/lib/gemini';

const BodySchema = z.object({
  text: z.string().min(2).max(4000),
  sourceName: z.string().max(160).optional().default('مصدر غير محدد'),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'يرجى إدخال نص صحيح للتحليل.' }, { status: 400 });
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: `المصدر: ${parsed.data.sourceName}\nالنص المرصود:\n${parsed.data.text}`,
      system_instruction:
        'أنت قارئ المشاعر والإنذار المبكر في رادار منصة بوصلة. حلل النص العربي (بما في ذلك اللهجات العربية والتهكم والسياق). أرجع JSON دقيقاً فقط يحتوي على sentiment وriskLevel وdialectNote وaiSummary وrecommendedAction.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            sentiment: { type: 'string', enum: ['positive', 'neutral', 'negative'] },
            riskLevel: { type: 'string', enum: ['low', 'medium', 'high'] },
            dialectNote: { type: 'string', description: 'وصف موجز للهجة أو الأسلوب مثل الفصحى أو التهكم.' },
            aiSummary: { type: 'string', description: 'ملخص تنفيذي قصير لا يتجاوز جملتين.' },
            recommendedAction: { type: 'string', description: 'التوصية المهنية الأولى لفريق العلاقات العامة.' },
          },
          required: ['sentiment', 'riskLevel', 'dialectNote', 'aiSummary', 'recommendedAction'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      return NextResponse.json({ error: 'تعذّر تحليل المشاعر.' }, { status: 502 });
    }

    const result = JSON.parse(raw);
    return NextResponse.json(result);
  } catch (err) {
    const { status, message } = extractGeminiErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
