import { apiGet, apiPost } from './client';
import {
  mockRadarStats,
  mockSentimentThisMonth,
  mockSentimentLastMonth,
  mockMentions,
  mockTrendingTopics,
  mockRadarAlerts,
} from '../mock-data/radar';
import { MentionItem, TrendingTopic, RadarAlert, RadarStats, SentimentDataPoint } from '@/types/radar';

let localAlerts = [...mockRadarAlerts];

export async function getRadarStats(): Promise<RadarStats> {
  return apiGet(() => mockRadarStats);
}

export async function getSentimentSeries(period: 'this_month' | 'last_month'): Promise<SentimentDataPoint[]> {
  return apiGet(() => (period === 'this_month' ? mockSentimentThisMonth : mockSentimentLastMonth));
}

export async function getTrendingTopics(): Promise<TrendingTopic[]> {
  return apiGet(() => mockTrendingTopics);
}

export async function getMentions(): Promise<MentionItem[]> {
  return apiGet(() => mockMentions);
}

export async function getRadarAlerts(): Promise<RadarAlert[]> {
  return apiGet(() => localAlerts);
}

export async function resolveAlert(alertId: string): Promise<RadarAlert[]> {
  return apiPost(() => {
    localAlerts = localAlerts.map((alt) =>
      alt.id === alertId ? { ...alt, resolved: true } : alt
    );
    return localAlerts;
  });
}
