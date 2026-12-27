import { mockDashboardData } from '@/lib/mock-data/dashboard';
import { DashboardSummary, MorningBriefSet } from '@/types/dashboard';

let currentDashboardState = { ...mockDashboardData };
let activeBriefVersion = 1;

export async function getDashboardData(): Promise<DashboardSummary> {
  // simulate slight async fetch delay
  await new Promise((resolve) => setTimeout(resolve, 150));
  return {
    ...currentDashboardState,
  };
}

export async function regenerateMorningBrief(targetVersion?: number): Promise<MorningBriefSet> {
  // simulate AI generation delay 1.5 seconds
  await new Promise((resolve) => setTimeout(resolve, 1500));
  if (targetVersion) {
    activeBriefVersion = targetVersion;
  } else {
    activeBriefVersion = activeBriefVersion === 1 ? 2 : 1;
  }
  const briefSet = currentDashboardState.morningBriefs.find((b) => b.version === activeBriefVersion);
  return briefSet || currentDashboardState.morningBriefs[0];
}
