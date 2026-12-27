import {
  mockCalendarPosts,
  mockInboxMessages,
  mockInfluencers,
  mockSocialAccounts,
  mockSmartSuggestion,
} from '@/lib/mock-data/social';
import {
  SocialPost,
  InboxMessage,
  Influencer,
  SocialAccount,
  SmartSuggestion,
  SocialPlatform,
  MessageStatus,
} from '@/types/social';

let calendarPostsStore: SocialPost[] = [...mockCalendarPosts];
let inboxStore: InboxMessage[] = [...mockInboxMessages];
let influencersStore: Influencer[] = [...mockInfluencers];
let accountsStore: SocialAccount[] = [...mockSocialAccounts];

export async function getCalendarPosts(): Promise<SocialPost[]> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return [...calendarPostsStore];
}

export async function createCalendarPost(post: {
  platform: SocialPlatform;
  content: string;
  date: string;
  time: string;
}): Promise<SocialPost> {
  await new Promise((resolve) => setTimeout(resolve, 200));

  const newPost: SocialPost = {
    id: `soc-${Date.now()}`,
    platform: post.platform,
    content: post.content,
    scheduledTime: `${post.date} - ${post.time}`,
    date: post.date,
    time: post.time,
    status: 'مجدول',
    likes: 0,
    shares: 0,
    comments: 0,
  };

  calendarPostsStore = [newPost, ...calendarPostsStore];
  return newPost;
}

export async function getSmartSuggestion(): Promise<SmartSuggestion> {
  await new Promise((resolve) => setTimeout(resolve, 800)); // simulate AI reasoning
  return { ...mockSmartSuggestion };
}

export async function getInboxMessages(): Promise<InboxMessage[]> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return [...inboxStore];
}

export async function replyToMessage(id: string, replyText: string): Promise<InboxMessage | null> {
  await new Promise((resolve) => setTimeout(resolve, 200));
  const index = inboxStore.findIndex((m) => m.id === id);
  if (index === -1) return null;

  const item = inboxStore[index];
  const updated: InboxMessage = {
    ...item,
    status: 'مغلقة',
    repliesHistory: [
      ...(item.repliesHistory || []),
      { sender: 'فريق الاتصال (أنت)', text: replyText, time: 'الآن' },
    ],
  };

  inboxStore[index] = updated;
  return updated;
}

export async function getInfluencers(): Promise<Influencer[]> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return [...influencersStore];
}

export async function createInfluencer(inf: {
  name: string;
  handle: string;
  platform: SocialPlatform;
  niche: string;
  followers?: string;
}): Promise<Influencer> {
  await new Promise((resolve) => setTimeout(resolve, 200));
  const created: Influencer = {
    id: `inf-${Date.now()}`,
    name: inf.name,
    handle: inf.handle.startsWith('@') ? inf.handle : `@${inf.handle}`,
    platform: inf.platform,
    followers: inf.followers || '150K',
    engagementRate: '4.5%',
    niche: inf.niche,
    status: 'قيد التفاوض',
  };

  influencersStore = [created, ...influencersStore];
  return created;
}

export async function getSocialAccounts(): Promise<SocialAccount[]> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return [...accountsStore];
}

export async function connectSocialAccount(platform: SocialPlatform): Promise<SocialAccount> {
  await new Promise((resolve) => setTimeout(resolve, 350));
  const newAccount: SocialAccount = {
    id: `acc-${Date.now()}`,
    platform: platform,
    username: `حساب ${platform} الجديد`,
    handle: `@roya_${platform.toLowerCase().replace(/\s+/g, '')}_official`,
    status: 'نشط',
    followersCount: '10K متابع',
    avatarUrl: `https://picsum.photos/seed/${platform}/100/100`,
  };

  accountsStore = [...accountsStore, newAccount];
  return newAccount;
}
