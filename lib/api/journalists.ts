import { apiGet, apiPost } from './client';
import { mockJournalists, getSmartRecommendations } from '../mock-data/journalists';
import { Journalist, JournalistInteraction, SmartRecommendationResult } from '@/types/journalists';

let localJournalists = [...mockJournalists];

export async function getJournalists(): Promise<Journalist[]> {
  return apiGet(() => localJournalists);
}

export async function addJournalistInteraction(
  journalistId: string,
  newInt: { type: JournalistInteraction['type']; summary: string; result: string }
): Promise<Journalist[]> {
  return apiPost(() => {
    const today = new Date().toISOString().split('T')[0];
    const createdInteraction: JournalistInteraction = {
      id: `int-${Date.now()}`,
      type: newInt.type,
      summary: newInt.summary,
      date: today,
      result: newInt.result,
    };

    localJournalists = localJournalists.map((j) => {
      if (j.id === journalistId) {
        return {
          ...j,
          lastContactDate: today,
          collaborationCount: j.collaborationCount + 1,
          interactions: [createdInteraction, ...j.interactions],
        };
      }
      return j;
    });

    return localJournalists;
  });
}

export async function getSmartJournalistRecommendations(storyIdea: string): Promise<SmartRecommendationResult[]> {
  return apiPost(() => getSmartRecommendations(storyIdea));
}
