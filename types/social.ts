export type SocialPlatform = 'منصة X' | 'لينكد إن' | 'إنستغرام' | 'فيسبوك';

export type SocialPostStatus = 'مجدول' | 'منشور' | 'مسودة';

export interface SocialPost {
  id: string;
  platform: SocialPlatform;
  content: string;
  scheduledTime: string; // e.g. "2026-08-01T14:00" or date "2026-08-01"
  date: string; // YYYY-MM-DD format for calendar placement
  time: string; // e.g. "02:00 مساءً"
  status: SocialPostStatus;
  likes: number;
  shares: number;
  comments: number;
  mediaUrl?: string;
  hashtags?: string[];
}

export type MessageStatus = 'جديدة' | 'مردود عليها' | 'مغلقة';
export type SentimentType = 'إيجابية' | 'غاضبة' | 'محايدة' | 'استفسار';

export interface InboxMessage {
  id: string;
  senderName: string;
  senderHandle: string;
  avatar?: string;
  platform: SocialPlatform;
  content: string;
  timestamp: string;
  status: MessageStatus;
  sentiment: SentimentType;
  aiSuggestedReply: string;
  repliesHistory?: { sender: string; text: string; time: string }[];
}

export interface Influencer {
  id: string;
  name: string;
  handle: string;
  platform: SocialPlatform;
  followers: string;
  engagementRate: string;
  niche: string;
  status: 'نشط' | 'قيد التفاوض' | 'مقترح' | 'مكتمل';
}

export interface SocialAccount {
  id: string;
  platform: SocialPlatform;
  username: string;
  handle: string;
  status: 'نشط' | 'منفصل';
  followersCount: string;
  avatarUrl?: string;
}

export interface SmartSuggestion {
  content: string;
  bestTime: string;
  hashtags: string[];
}
