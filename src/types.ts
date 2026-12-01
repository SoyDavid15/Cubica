export type ThemeMode = 'light' | 'dark';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export type WorkflowStage =
  | 'idea'
  | 'research'
  | 'script'
  | 'production'
  | 'published';

export type AiProvider = 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'groq' | 'nvidia';
export type VideoPlatform = 'youtube' | 'tiktok';

export interface AppSettings {
  youtubeApiKey: string;
  regionCode: string;
  lang: string;
  theme: ThemeMode;
  aiKeys: Partial<Record<AiProvider, string>>;
  aiModels: Partial<Record<AiProvider, string>>;
}

export interface NicheSummary {
  id: string;
  name: string;
  query: string;
  avgViews: number;
  engagementRate: number;
  competition: 'Baja' | 'Media' | 'Alta';
  momentum: 'Subiendo' | 'Estable' | 'Viral';
  topKeywords: string[];
  sampleCount: number;
}

export interface VideoOutlier {
  id: string;
  title: string;
  channelTitle: string;
  channelSubscribers: number;
  views: number;
  likes: number;
  comments: number;
  publishedAt: string;
  thumbnail: string;
  outlierScore: number;
  viewsPerDay: number;
  url: string;
  tags: string[];
}

export interface WikiTrendingTopic {
  article: string;
  views: number;
  rank: number;
}

export interface RedditTopic {
  id: string;
  title: string;
  subreddit: string;
  score: number;
  comments: number;
  url: string;
  createdUtc: number;
}

export interface HackerNewsTopic {
  id: string;
  title: string;
  points: number;
  comments: number;
  url: string;
  createdAt: string;
}

export interface NichesApiResponse {
  mode: 'live' | 'demo';
  regionCode: string;
  niches: NicheSummary[];
  trendingVideos: VideoOutlier[];
  wikiTrending: WikiTrendingTopic[];
  error?: string;
}

export interface TopicsApiResponse {
  query: string;
  youtube: {
    mode: 'live' | 'demo';
    query: string;
    videos: VideoOutlier[];
    topKeywords: Array<{ word: string; count: number }>;
    error?: string;
  };
  suggestions: string[];
  reddit: RedditTopic[];
  hackerNews: HackerNewsTopic[];
}

export interface AiTopic {
  title: string;
  angle: string;
  demand: 'Alta' | 'Media' | 'Baja';
  channelFit?: 'Alta' | 'Media' | 'Baja' | null;
  keywords: string[];
  why: string;
  evidence?: string;
}

export interface AiChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiIntentApiResponse {
  mode?: 'conversation' | 'research';
  response?: string;
  intentSummary: string;
  searchQueries: string[];
  provider: AiProvider;
  model?: string;
  error?: string;
}

export interface VideoScriptApiResponse {
  provider: AiProvider;
  model?: string;
  platform: VideoPlatform;
  ready: boolean;
  clarifyingQuestion: string;
  title: string;
  hook: string;
  segments: Array<{
    section: string;
    narration: string;
    visualNotes: string;
  }>;
  callToAction: string;
  targetDurationSeconds: number;
  error?: string;
}

export interface AiAnalysisApiResponse {
  query: string;
  provider: AiProvider;
  model?: string;
  lang: string;
  summary: string;
  opportunities: AiTopic[];
  gaps: string[];
  keywords: string[];
  error?: string;
}

export interface ChannelVideoRef {
  title: string;
  publishedAt: string;
}

export interface ChannelContextApiResponse {
  channelId: string;
  title: string;
  handle?: string;
  description?: string;
  subscriberCount?: number;
  videoCount?: number;
  recentVideos: ChannelVideoRef[];
  about: string;
  error?: string;
}

/** Contexto del creador que el asistente conversacional guarda en el navegador. */
export interface AssistantContext {
  kind: 'channel' | 'about';
  title: string;
  about: string;
  /** Término de búsqueda que representa el espacio del canal/descripción. */
  searchSeed: string;
  handle?: string;
  channelId?: string;
  subscriberCount?: number;
}

export interface VideoProject {
  id: string;
  title: string;
  niche: string;
  stage: WorkflowStage;
  sourceLabel: string;
  sourceUrl?: string;
  hook: string;
  scriptBody: string;
  thumbnailConcept: string;
  thumbnailText: string;
  checklist: {
    hookValidated: boolean;
    thumbnailReady: boolean;
    chaptersAdded: boolean;
    tagsOptimized: boolean;
  };
  createdAt: string;
  updatedAt: string;
}
