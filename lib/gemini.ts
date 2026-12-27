import { GoogleGenAI } from '@google/genai';

export const GEMINI_MODEL = 'gemini-helium';

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('لم يتم العثور على مفتاح GEMINI_API_KEY على الخادم.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function extractGeminiErrorMessage(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('GEMINI_API_KEY')) {
    return { status: 503, message: 'خدمة الذكاء الاصطناعي غير مفعلة حالياً على الخادم. يرجى التحقق من Settings > Secrets.' };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, message: 'تم بلوغ حد الاستخدام المؤقت لخدمة Gemini. يرجى المحاولة بعد قليل.' };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return { status: 403, message: 'يرجى التحقق من مفتاح Gemini API في Settings > Secrets.' };
  }
  return { status: 500, message: `تعذّر إتمام الطلب من Gemini: ${msg.slice(0, 200)}` };
}
