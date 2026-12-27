import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getGeminiClient, GEMINI_MODEL, extractGeminiErrorMessage } from '@/lib/gemini';

const MsgSchema = z.object({
  role: z.enum(['user', 'assistant']),
  text: z.string().min(1).max(3000),
});

const BodySchema = z.object({
  messages: z.array(MsgSchema).min(1).max(20),
  pathname: z.string().max(120).optional().default('/'),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'يرجى كتابة رسالة صالحة.' }, { status: 400 });
    }

    const { messages, pathname } = parsed.data;
    const ai = getGeminiClient();

    const conversation = messages
      .map((m) => `${m.role === 'user' ? 'المستخدم' : 'مساعد بوصلة'}: ${m.text}`)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: `الصفحة الحالية: ${pathname}\n\nسجل المحادثة:\n${conversation}\n\nأجب على آخر رسالة للمستخدم بوضوح واختصار عملي.`,
      system_instruction: [
        'أنت «مساعد بوصلة الذكي» — المساعد المدمج في جميع شاشات منصة بوصلة (BOUSLA) للعلاقات العامة الذكية.',
        'تضم المنصة: البوابة العامة (المجال المهني /professional، المجال الأكاديمي /academic، مجال سوق العمل /careers، خارطة الطريق /roadmap) ولوحة العمل (/dashboard وتشمل استوديو المحتوى والقوالب العشرة، البيانات الصحفية، التواصل الاجتماعي، رادار الإعلام، دليل الصحفيين، مركز الأزمات، الفعاليات، خدمة المتعاملين، التحليلات، وإدارة الصلاحيات /admin).',
        'ساعد المستخدم في الإجابة عن استفسارات العلاقات العامة، إرشاده للصفحة المناسبة داخل المنصة، واقتراح مسودات سريعة.',
        'التزم بالقاعدة الذهبية: المخرجات مسودات إرشادية ولا يُختلق أي رقم أو اسم أو تصريح رسمي.',
      ].join('\n'),
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      return NextResponse.json({ error: 'لم يتم الحصول على رد.' }, { status: 502 });
    }
    return NextResponse.json({ reply });
  } catch (err) {
    const { status, message } = extractGeminiErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
