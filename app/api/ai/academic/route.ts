import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getGeminiClient, GEMINI_MODEL, extractGeminiErrorMessage } from '@/lib/gemini';

const BodySchema = z.object({
  mode: z.enum(['quiz', 'summarize']),
  courseTitle: z.string().min(2).max(200),
  content: z.string().min(2).max(6000),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'بيانات المقرر غير صالحة.' }, { status: 400 });
    }

    const ai = getGeminiClient();

    if (parsed.data.mode === 'summarize') {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: `المقرر: ${parsed.data.courseTitle}\nالمحتوى:\n${parsed.data.content}`,
        system_instruction:
          'لخّص المفاهيم الدراسية التالية لطلاب قسم الإعلام والعلاقات العامة في نقاط واضحة ومرتبطة بالتطبيق العملي مع أسلوب تحفيزي بسيط.',
        store: false,
      });
      return NextResponse.json({ summary: interaction.output_text?.trim() || '' });
    }

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: `أنشئ 3 أسئلة اختيار من متعدد تعليمية محفزة حول المقرر التالي:\n${parsed.data.courseTitle}\n${parsed.data.content}`,
      system_instruction:
        'أنت أستاذ مساعد في قسم العلاقات العامة. أرجع JSON يضم مصفوفة questions حيث لكل سؤال question وoptions (3 خيارات) وcorrectIndex (0 أو 1 أو 2) وexplanation.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const parsedJson = JSON.parse(interaction.output_text?.trim() || '{"questions":[]}');
    return NextResponse.json(parsedJson);
  } catch (err) {
    const { status, message } = extractGeminiErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
