import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getGeminiClient, extractGeminiErrorMessage } from '@/lib/gemini';

const BodySchema = z.object({
  prompt: z.string().min(3).max(1200),
  aspectRatio: z
    .enum(['1:1', '4:3', '16:9', '9:16', '3:4', '4:5'])
    .optional()
    .default('16:9'),
});

const IMAGE_MODEL = 'gemini-3.1-flash-lite-image';

export async function POST(req: NextRequest) {
  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'يرجى كتابة وصف واضح للصورة (3 أحرف على الأقل).' },
        { status: 400 }
      );
    }

    const { prompt, aspectRatio } = parsed.data;
    const ai = getGeminiClient();

    const enhancedPrompt = [
      'Clean, modern, high-craft editorial public relations visual suitable for an Arabic institutional campaign.',
      'Color harmony friendly to deep royal navy (#0B254E), royal blue (#0066B3), sky cyan (#33B5F2), and subtle amber gold (#FFB82B) accents.',
      'No embedded gibberish text, no watermarks, crisp lighting and balanced composition.',
      `Scene description: ${prompt}`,
    ].join(' ');

    const interaction = await ai.interactions.create({
      model: IMAGE_MODEL,
      input: enhancedPrompt,
      response_format: {
        type: 'image',
        aspect_ratio: aspectRatio,
      },
      store: false,
    });

    const img = interaction.output_image;
    if (!img?.data) {
      return NextResponse.json(
        { error: 'لم يُرجع Gemini صورة لهذا الوصف. جرّب صياغة أوضح.' },
        { status: 502 }
      );
    }

    const mimeType = img.mime_type || 'image/png';
    return NextResponse.json({
      dataUrl: `data:${mimeType};base64,${img.data}`,
      mimeType,
      notice: 'صورة مولدة بـ Gemini — يُرجى مراجعتها والتأكد من ملاءمتها قبل الاعتماد والنشر.',
    });
  } catch (err) {
    const { status, message } = extractGeminiErrorMessage(err);
    return NextResponse.json({ error: message }, { status });
  }
}
