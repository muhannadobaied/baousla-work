import {
  mockGeneratedDraftVariants,
  mockSavedDrafts,
  initialBrandVoiceProfile,
} from '@/lib/mock-data/content';
import {
  ContentDraft,
  GeneratedDraftVariant,
  BrandVoiceProfile,
  ContentType,
  ContentTone,
} from '@/types/content';

let draftsStore: ContentDraft[] = [...mockSavedDrafts];
let brandVoiceStore: BrandVoiceProfile = { ...initialBrandVoiceProfile };

export async function getSavedDrafts(): Promise<ContentDraft[]> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return [...draftsStore];
}

export async function generateContentDrafts(params: {
  type: ContentType;
  topic: string;
  keyPoints: string[];
  tone: ContentTone;
}): Promise<GeneratedDraftVariant[]> {
  // simulate step by step AI generation delay in client component or here
  await new Promise((resolve) => setTimeout(resolve, 300));
  
  // Return tailored versions based on prompt or topic
  return mockGeneratedDraftVariants.map((variant) => {
    return {
      ...variant,
      title: `${variant.title}`,
      excerpt: `محتوى مخصص لموضوع: "${params.topic}" بنبرة ${params.tone}`,
    };
  });
}

export async function approveDraftVariant(variant: GeneratedDraftVariant, type: ContentType): Promise<ContentDraft> {
  await new Promise((resolve) => setTimeout(resolve, 200));
  const newDraft: ContentDraft = {
    id: `draft-${Date.now()}`,
    title: variant.title,
    excerpt: variant.excerpt,
    content: variant.content,
    type: type,
    status: 'جاهزة',
    author: 'سارة العتيبي (استوديو المحتوى)',
    createdAt: new Date().toISOString().split('T')[0],
    updatedAt: new Date().toISOString().split('T')[0],
    tags: ['ذكي', 'استوديو المحتوى', 'معتمد'],
    aiGenerated: true,
    tone: variant.tone,
  };

  draftsStore = [newDraft, ...draftsStore];
  return newDraft;
}

export async function deleteDraft(id: string): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  draftsStore = draftsStore.filter((d) => d.id !== id);
  return true;
}

export async function getBrandVoiceProfile(): Promise<BrandVoiceProfile> {
  await new Promise((resolve) => setTimeout(resolve, 100));
  return { ...brandVoiceStore };
}

export async function updateBrandVoiceProfile(profile: BrandVoiceProfile): Promise<BrandVoiceProfile> {
  await new Promise((resolve) => setTimeout(resolve, 200));
  brandVoiceStore = { ...profile };
  return { ...brandVoiceStore };
}
