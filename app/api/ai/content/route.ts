import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getGeminiClient, GEMINI_MODEL, extractGeminiErrorMessage } from '@/lib/gemini';

const BodySchema = z.object({
  mode: z.enum(['template', 'press_release', 'social', 'rewrite', 'ticket_reply', 'proofread']).default('press_release'),
  title: z.string().max(300).optional().default(''),
  tone: z.string().max(80).optional().default('رسمي ومهني'),
  content: z.string().min(2).max(12000),
  context: z.string().max(4000).optional().default(''),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'بيانات الإدخال غير مكتملة أو أطول من المسموح.' }, { status: 400 });
    }

    const { mode, title, tone, content, context } = parsed.data;
    const ai = getGeminiClient();

    const modeInstructions: Record<string, string> = {
      template: 'أنت مساعد تحرير في منصة بوصلة. نظّم البيانات المدخلة في مسودة عربية مهنية وفق القالب المطلوب، واقترح تحسينات واضحة، ونبّه لأي بيانات ناقصة (تاريخ، مكان، مصدر، تصريح).',
      press_release: 'اكتب مسودة بيان صحفي عربي رصين بأسلوب الهرم المقلوب: عنوان واضح، مقدمة تجيب على الأسئلة الخمسة، متن منظم، مكان مخصص للتصريح المعتمد [يُستكمل بعد الاعتماد]، وخاتمة وبيانات تواصل.',
      social: 'حوّل المحتوى إلى مسودة منشورات متكيفة مع منصات التواصل الاجتماعي العربية (منصة X، لينكد إن، إنستغرام، فيسبوك) مع دعوة واضحة للتفاعل.',
      rewrite: 'أعد صياغة النص العربي التالي بالنبرة المطلوبة مع الحفاظ الكامل على الحقائق وعدم اختلاق أي معلومات.',
      ticket_reply: 'اقترح مسودة رد رسمي هادئ ومهني ومتعاطف على هذا الاستفسار الإعلامي أو الشكوى.',
      proofread: 'دقق النص التالي لغوياً وإملائياً وأسلوبياً بالعربية الفصحى المبسطة، ثم اعرض النسخة المصححة تليها قائمة موجزة بأبرز التعديلات.',
    };

    const systemInstruction = [
      'أنت الكاتب الذكي في منصة بوصلة (BOUSLA) للعلاقات العامة الذكية.',
      'القاعدة الذهبية الإلزامية: كل مخرج هو مسودة أولى تتطلب مراجعة واعتماداً بشرياً.',
      'ممنوع تماماً اختلاق أسماء أشخاص أو تصريحات أو أرقام أو تواريخ أو أماكن غير موجودة في المدخلات. عند نقص معلومة ضع علامة واضحة مثل [يُستكمل من المسؤول].',
      `الأسلوب المطلوب: ${tone}.`,
      modeInstructions[mode],
    ].join('\n');

    const prompt = [
      title ? `العنوان / القالب: ${title}` : '',
      context ? `معلومات إضافية: ${context}` : '',
      `المدخلات:\n${content}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      return NextResponse.json({ error: 'لم يرجع Gemini نصاً لهذه العملية.' }, { status: 502 });
    }

    return NextResponse.json({ text, draftNotice: 'مسودة أولية مولدة بـ Gemini — تتطلب مراجعة واعتماداً بشرياً قبل النشر.' });
  } catch (err) {
    const { status, message } = extractGeminiErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
