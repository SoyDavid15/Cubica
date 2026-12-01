import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  Compass,
  Flame,
  Kanban,
  LogOut,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { apiUrl } from './lib/api';
import { resolveAiModel } from './lib/aiModels';
import { supabase } from './lib/supabase';
import { AuthScreen } from './components/AuthScreen';
import { AssistantChat } from './components/AssistantChat';
import { NicheTrends } from './components/NicheTrends';
import { NicheExplorer } from './components/NicheExplorer';
import { TopicFinder } from './components/TopicFinder';
import { WorkflowBoard } from './components/WorkflowBoard';
import { SettingsModal } from './components/SettingsModal';
import {
  AiProvider,
  AiAnalysisApiResponse,
  AiChatHistoryMessage,
  AiIntentApiResponse,
  AppSettings,
  AssistantContext,
  AuthUser,
  ChannelContextApiResponse,
  NichesApiResponse,
  ThemeMode,
  TopicsApiResponse,
  VideoPlatform,
  VideoScriptApiResponse,
  VideoProject,
  WorkflowStage,
} from './types';

type ActiveTab = 'assistant' | 'niches' | 'topics' | 'workflow';

const SETTINGS_KEY = 'mono_yt_settings_v1';
const ASSISTANT_CONTEXT_KEY = 'mono_yt_assistant_v1';

const DEFAULT_SETTINGS: AppSettings = {
  youtubeApiKey: '',
  regionCode: 'ES',
  lang: 'es',
  theme: 'light',
  aiKeys: {},
  aiModels: {},
};

const TAB_LABELS: Record<ActiveTab, string> = {
  assistant: 'Asistente',
  niches: 'Explorador de Nichos',
  topics: 'Temas Populares',
  workflow: 'Flujo de Creación',
};

const AI_PROVIDER_ORDER: AiProvider[] = [
  'openai',
  'anthropic',
  'gemini',
  'deepseek',
  'groq',
  'nvidia',
];

interface SupabaseSettingsRow {
  user_id: string;
  youtube_api_key: string;
  ai_keys: Partial<Record<AiProvider, string>> | null;
  ai_models: Partial<Record<AiProvider, string>> | null;
  region_code: string;
  lang: string;
  theme: ThemeMode;
}

function readLocalSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      aiKeys: { ...(parsed.aiKeys ?? {}) },
      aiModels: { ...(parsed.aiModels ?? {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function readAssistantContext(): AssistantContext | null {
  try {
    const raw = localStorage.getItem(ASSISTANT_CONTEXT_KEY);
    return raw ? (JSON.parse(raw) as AssistantContext) : null;
  } catch {
    return null;
  }
}

interface SupabaseProjectRow {
  id: string;
  user_id: string;
  title: string;
  niche: string;
  stage: WorkflowStage;
  source_label: string;
  source_url: string | null;
  hook: string;
  script_body: string;
  thumbnail_concept: string;
  thumbnail_text: string;
  checklist: VideoProject['checklist'] | null;
  created_at: string;
  updated_at: string;
}

function mapRowToProject(row: SupabaseProjectRow): VideoProject {
  return {
    id: row.id,
    title: row.title,
    niche: row.niche,
    stage: row.stage,
    sourceLabel: row.source_label,
    sourceUrl: row.source_url ?? undefined,
    hook: row.hook,
    scriptBody: row.script_body,
    thumbnailConcept: row.thumbnail_concept,
    thumbnailText: row.thumbnail_text,
    checklist: row.checklist ?? {
      hookValidated: false,
      thumbnailReady: false,
      chaptersAdded: false,
      tagsOptimized: false,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('assistant');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);

  const [settings, setSettings] = useState<AppSettings>(readLocalSettings);
  const [assistantContext, setAssistantContext] = useState<AssistantContext | null>(
    readAssistantContext
  );
  const [chatSeed, setChatSeed] = useState<{ q: string; token: number } | null>(null);

  const [projects, setProjects] = useState<VideoProject[]>([]);
  const [nichesData, setNichesData] = useState<NichesApiResponse | null>(null);
  const [nichesLoading, setNichesLoading] = useState(false);

  const [topicQuery, setTopicQuery] = useState('inteligencia artificial');
  const [topicOrder, setTopicOrder] = useState<'viewCount' | 'relevance' | 'date'>('viewCount');
  const [topicsData, setTopicsData] = useState<TopicsApiResponse | null>(null);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [aiProvider, setAiProvider] = useState<AiProvider>('openai');
  const [aiAnalysisData, setAiAnalysisData] = useState<AiAnalysisApiResponse | null>(null);
  const [aiAnalysisLoading, setAiAnalysisLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const connectedAiProviders = AI_PROVIDER_ORDER.filter((provider) =>
    Boolean((settings.aiKeys?.[provider] || '').trim())
  );
  // Si el proveedor seleccionado no tiene clave, el chat usa el primero conectado.
  const assistantAiProvider = connectedAiProviders.includes(aiProvider)
    ? aiProvider
    : (connectedAiProviders[0] ?? aiProvider);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    if (!supabase) {
      setAuthChecking(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (u) {
        setUser({
          id: u.id,
          email: u.email || '',
          name:
            (u.user_metadata?.name as string) ||
            (u.email ? u.email.split('@')[0] : 'Creador'),
        });
      }
      setAuthChecking(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const u = session?.user;
        if (u) {
          setUser({
            id: u.id,
            email: u.email || '',
            name:
              (u.user_metadata?.name as string) ||
              (u.email ? u.email.split('@')[0] : 'Creador'),
          });
        } else {
          setUser(null);
          setProjects([]);
        }
      }
    );

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProjects([]);
  };

  const handleSetAssistantContext = useCallback((ctx: AssistantContext | null) => {
    setAssistantContext(ctx);
    try {
      if (ctx) {
        localStorage.setItem(ASSISTANT_CONTEXT_KEY, JSON.stringify(ctx));
      } else {
        localStorage.removeItem(ASSISTANT_CONTEXT_KEY);
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    if (!supabase || !user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (cancelled) return;

      if (data) {
        const row = data as SupabaseSettingsRow;
        setSettings((s) => ({
          ...s,
          youtubeApiKey: row.youtube_api_key || s.youtubeApiKey,
          aiKeys: { ...s.aiKeys, ...(row.ai_keys ?? {}) },
          aiModels: { ...s.aiModels, ...(row.ai_models ?? {}) },
          regionCode: row.region_code || s.regionCode,
          lang: row.lang || s.lang,
          theme: row.theme || s.theme,
        }));
      } else {
        const local = readLocalSettings();
        await supabase.from('user_settings').upsert({
          user_id: user.id,
          youtube_api_key: local.youtubeApiKey,
          ai_keys: local.aiKeys ?? {},
          ai_models: local.aiModels ?? {},
          region_code: local.regionCode,
          lang: local.lang,
          theme: local.theme,
          updated_at: new Date().toISOString(),
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const persistSettings = useCallback(
    (next: AppSettings) => {
      setSettings(next);
      if (supabase && user) {
        supabase
          .from('user_settings')
          .upsert({
            user_id: user.id,
            youtube_api_key: next.youtubeApiKey,
            ai_keys: next.aiKeys ?? {},
            ai_models: next.aiModels ?? {},
            region_code: next.regionCode,
            lang: next.lang,
            theme: next.theme,
            updated_at: new Date().toISOString(),
          });
      }
    },
    [user]
  );

  const fetchProjects = useCallback(async () => {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('video_projects')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });

    if (!error && data) {
      setProjects((data as SupabaseProjectRow[]).map(mapRowToProject));
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchProjects();
    }
  }, [user, fetchProjects]);

  const fetchNiches = useCallback(async () => {
    if (!user) return;
    setNichesLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (settings.youtubeApiKey) {
        headers['x-youtube-api-key'] = settings.youtubeApiKey;
      }
      const res = await fetch(
        apiUrl(
          `/api/niches?region=${encodeURIComponent(settings.regionCode)}&lang=${encodeURIComponent(
            settings.lang
          )}`
        ),
        { headers }
      );
      if (res.ok) {
        const json = (await res.json()) as NichesApiResponse;
        setNichesData(json);
      }
    } finally {
      setNichesLoading(false);
    }
  }, [user, settings.youtubeApiKey, settings.regionCode, settings.lang]);

  const fetchTopics = useCallback(
    async (
      q: string,
      ord: 'viewCount' | 'relevance' | 'date' = topicOrder,
      langOverride?: string
    ): Promise<TopicsApiResponse | null> => {
      setTopicsLoading(true);
      setTopicQuery(q);
      setTopicOrder(ord);
      const effectiveLang = langOverride ?? settings.lang;
      try {
        const headers: Record<string, string> = {};
        if (settings.youtubeApiKey) {
          headers['x-youtube-api-key'] = settings.youtubeApiKey;
        }
        const res = await fetch(
          apiUrl(
            `/api/topics?q=${encodeURIComponent(q)}&region=${encodeURIComponent(
              settings.regionCode
            )}&lang=${encodeURIComponent(effectiveLang)}&order=${ord}`
          ),
          { headers }
        );
        if (res.ok) {
          const json = (await res.json()) as TopicsApiResponse;
          setTopicsData(json);
          return json;
        }
        return null;
      } finally {
        setTopicsLoading(false);
      }
    },
    [settings.youtubeApiKey, settings.regionCode, settings.lang, topicOrder]
  );

  useEffect(() => {
    if (user) {
      fetchNiches();
    }
  }, [user, fetchNiches]);

  useEffect(() => {
    if (user && activeTab === 'topics' && !topicsData) {
      fetchTopics(topicQuery, topicOrder);
    }
  }, [user, activeTab, topicsData, fetchTopics, topicQuery, topicOrder]);

  const handleSelectNiche = (query: string) => {
    setActiveTab('topics');
    fetchTopics(query, 'viewCount');
  };

  const handleTopicLangChange = (lang: string) => {
    persistSettings({ ...settings, lang });
    fetchTopics(topicQuery, topicOrder, lang);
  };

  const buildAiResultsPayload = useCallback(
    (data: TopicsApiResponse | null): Record<string, unknown> =>
      data
        ? {
            youtube: (data.youtube.videos || []).slice(0, 12).map((v) => ({
              title: v.title,
              channel: v.channelTitle,
              views: v.views,
              outlierScore: v.outlierScore,
              viewsPerDay: v.viewsPerDay,
            })),
            reddit: (data.reddit || []).slice(0, 6).map((r) => ({
              title: r.title,
              subreddit: r.subreddit,
              score: r.score,
              comments: r.comments,
            })),
            hackerNews: (data.hackerNews || []).slice(0, 5).map((h) => ({
              title: h.title,
              points: h.points,
              comments: h.comments,
            })),
            suggestions: (data.suggestions || []).slice(0, 12),
            topKeywords: (data.youtube.topKeywords || []).slice(0, 10),
          }
        : {},
    []
  );

  const fetchAiIntent = useCallback(
    async (
      message: string,
      provider: AiProvider,
      channelContext: AssistantContext | null,
      history: AiChatHistoryMessage[] = []
    ): Promise<AiIntentApiResponse> => {
      try {
        const res = await fetch(apiUrl('/api/ai-intent'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
            provider,
            apiKey: (settings.aiKeys?.[provider] || '').trim(),
            model: resolveAiModel(provider, settings.aiModels?.[provider]),
            lang: settings.lang,
            region: settings.regionCode,
            channelContext,
            history,
          }),
        });
        if (res.ok) {
          return (await res.json()) as AiIntentApiResponse;
        }
        const err = (await res.json().catch(() => ({}))) as { detail?: string };
        return {
          intentSummary: '',
          searchQueries: [],
          provider,
          error: err.detail || 'No se pudo interpretar tu petición con IA.',
        };
      } catch {
        return {
          intentSummary: '',
          searchQueries: [],
          provider,
          error: 'No se pudo contactar con el servidor para interpretar tu petición.',
        };
      }
    },
    [settings.aiKeys, settings.aiModels, settings.lang, settings.regionCode]
  );

  const fetchVideoScript = useCallback(
    async (
      message: string,
      platform: VideoPlatform,
      provider: AiProvider,
      channelContext: AssistantContext | null,
      history: AiChatHistoryMessage[]
    ): Promise<VideoScriptApiResponse> => {
      try {
        const res = await fetch(apiUrl('/api/ai-script'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
            platform,
            provider,
            apiKey: (settings.aiKeys?.[provider] || '').trim(),
            model: resolveAiModel(provider, settings.aiModels?.[provider]),
            lang: settings.lang,
            channelContext,
            history,
          }),
        });
        if (res.ok) {
          return (await res.json()) as VideoScriptApiResponse;
        }
        const err = (await res.json().catch(() => ({}))) as { detail?: string };
        return {
          provider,
          platform,
          ready: false,
          clarifyingQuestion: '',
          title: '',
          hook: '',
          segments: [],
          callToAction: '',
          targetDurationSeconds: 0,
          error: err.detail || 'No se pudo generar el guion.',
        };
      } catch {
        return {
          provider,
          platform,
          ready: false,
          clarifyingQuestion: '',
          title: '',
          hook: '',
          segments: [],
          callToAction: '',
          targetDurationSeconds: 0,
          error: 'No se pudo contactar con el servidor para generar el guion.',
        };
      }
    },
    [settings.aiKeys, settings.aiModels, settings.lang]
  );

  const fetchAiAnalysis = useCallback(
    async (
      query: string,
      provider: AiProvider,
      resultsOverride?: Record<string, unknown>,
      userGoal = '',
      channelContext: AssistantContext | null = null
    ): Promise<AiAnalysisApiResponse | null> => {
      setAiProvider(provider);
      setAiAnalysisLoading(true);
      try {
        const results = resultsOverride ?? buildAiResultsPayload(topicsData);

        const res = await fetch(apiUrl('/api/ai-analysis'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query,
            provider,
            apiKey: (settings.aiKeys?.[provider] || '').trim(),
            model: resolveAiModel(provider, settings.aiModels?.[provider]),
            lang: settings.lang,
            region: settings.regionCode,
            results,
            userGoal,
            channelContext,
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as AiAnalysisApiResponse;
          setAiAnalysisData(json);
          return json;
        }
        const err = (await res.json().catch(() => ({}))) as { detail?: string };
        const errPayload: AiAnalysisApiResponse = {
          query,
          provider,
          lang: settings.lang,
          summary: '',
          opportunities: [],
          gaps: [],
          keywords: [],
          error: err.detail || 'No se pudo analizar con IA.',
        };
        setAiAnalysisData(errPayload);
        return errPayload;
      } catch {
        const errPayload: AiAnalysisApiResponse = {
          query,
          provider,
          lang: settings.lang,
          summary: '',
          opportunities: [],
          gaps: [],
          keywords: [],
          error: 'No se pudo contactar con el servidor.',
        };
        setAiAnalysisData(errPayload);
        return errPayload;
      } finally {
        setAiAnalysisLoading(false);
      }
    },
    [topicsData, buildAiResultsPayload, settings.aiKeys, settings.aiModels, settings.lang, settings.regionCode]
  );

  const handleAiProviderChange = (provider: AiProvider) => {
    setAiProvider(provider);
  };

  const handleAnalyzeChannel = useCallback(
    async (channel: string): Promise<ChannelContextApiResponse | null> => {
      try {
        const res = await fetch(apiUrl('/api/channel-context'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ channel, apiKey: settings.youtubeApiKey }),
        });
        if (res.ok) {
          return (await res.json()) as ChannelContextApiResponse;
        }
        const err = (await res.json().catch(() => ({}))) as { detail?: string };
        return {
          channelId: '',
          title: '',
          recentVideos: [],
          about: '',
          error: err.detail || 'No se pudo analizar el canal.',
        };
      } catch {
        return {
          channelId: '',
          title: '',
          recentVideos: [],
          about: '',
          error: 'No se pudo contactar con el servidor.',
        };
      }
    },
    [settings.youtubeApiKey]
  );

  const handleAiModelChange = (provider: AiProvider, model: string) => {
    persistSettings({
      ...settings,
      aiModels: { ...(settings.aiModels ?? {}), [provider]: model },
    });
  };

  const handleCreateProjectFromTopic = async (payload: {
    title: string;
    niche: string;
    sourceLabel: string;
    sourceUrl?: string;
  }) => {
    if (!supabase || !user) return;
    const now = new Date().toISOString();
    const newRow = {
      id: `proj-${Date.now()}`,
      user_id: user.id,
      title: payload.title,
      niche: payload.niche || 'General',
      stage: 'idea',
      source_label: payload.sourceLabel || 'Manual',
      source_url: payload.sourceUrl ?? null,
      hook: '',
      script_body: '',
      thumbnail_concept: '',
      thumbnail_text: '',
      checklist: {
        hookValidated: false,
        thumbnailReady: false,
        chaptersAdded: false,
        tagsOptimized: false,
      },
      created_at: now,
      updated_at: now,
    };

    const { data, error } = await supabase
      .from('video_projects')
      .insert(newRow)
      .select()
      .single();

    if (error) {
      showToast('Error al guardar en Supabase');
      return;
    }

    if (data) {
      setProjects((prev) => [mapRowToProject(data as SupabaseProjectRow), ...prev]);
      showToast('Tema guardado en Supabase');
    }
  };

  const handleAddManualProject = (title: string, niche: string) => {
    handleCreateProjectFromTopic({
      title,
      niche,
      sourceLabel: 'Manual',
    });
  };

  const handleUpdateProject = async (updated: VideoProject) => {
    const now = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) => (p.id === updated.id ? { ...updated, updatedAt: now } : p))
    );
    if (!supabase || !user) return;
    await supabase
      .from('video_projects')
      .update({
        title: updated.title,
        niche: updated.niche,
        stage: updated.stage,
        source_label: updated.sourceLabel,
        source_url: updated.sourceUrl ?? null,
        hook: updated.hook,
        script_body: updated.scriptBody,
        thumbnail_concept: updated.thumbnailConcept,
        thumbnail_text: updated.thumbnailText,
        checklist: updated.checklist,
        updated_at: now,
      })
      .eq('id', updated.id)
      .eq('user_id', user.id);
  };

  const handleDeleteProject = async (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (supabase && user) {
      await supabase
        .from('video_projects')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
    }
    showToast('Proyecto eliminado');
  };

  if (authChecking) {
    return (
      <div
        className="app-shell"
        style={{
          minHeight: '100vh',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ fontSize: 13, color: 'var(--fg-muted)' }}>
          Verificando sesión…
        </span>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        theme={settings.theme}
        onToggleTheme={() =>
          setSettings((s) => ({
            ...s,
            theme: s.theme === 'light' ? 'dark' : 'light',
          }))
        }
      />
    );
  }

  return (
    <div className="app-layout">
      {/* ── Sidebar ──────────────────────── */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">M/</div>
          <span style={{ fontWeight: 600, fontSize: 14 }}>Mono Studio</span>
        </div>

        <nav className="sidebar-nav">
          <button
            className={`sidebar-item ${activeTab === 'assistant' ? 'active' : ''}`}
            onClick={() => setActiveTab('assistant')}
          >
            <Bot size={16} /> Asistente
          </button>
          <button
            className={`sidebar-item ${activeTab === 'niches' ? 'active' : ''}`}
            onClick={() => setActiveTab('niches')}
          >
            <Compass size={16} /> Nichos
          </button>
          <button
            className={`sidebar-item ${activeTab === 'topics' ? 'active' : ''}`}
            onClick={() => setActiveTab('topics')}
          >
            <Flame size={16} /> Temas
          </button>
          <button
            className={`sidebar-item ${activeTab === 'workflow' ? 'active' : ''}`}
            onClick={() => setActiveTab('workflow')}
          >
            <Kanban size={16} /> Flujo
            {projects.length > 0 && (
              <span className="sidebar-count">{projects.length}</span>
            )}
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user" title={user.email}>
            {user.name}
          </div>
          <div className="sidebar-actions">
            <button
              className="btn btn-sm"
              onClick={() => setSettingsOpen(true)}
              title="Ajustes"
              style={{ flex: 1 }}
            >
              <Settings size={13} />
              Ajustes
              <span
                className="mono"
                style={{
                  fontSize: 10,
                  marginLeft: 'auto',
                  color: 'var(--fg-subtle)',
                }}
              >
                {settings.youtubeApiKey ? 'LIVE' : 'DEMO'}
              </span>
            </button>
            <button
              className="btn btn-icon"
              onClick={() =>
                persistSettings({
                  ...settings,
                  theme: settings.theme === 'light' ? 'dark' : 'light',
                })
              }
              title="Alternar tema"
              aria-label="Alternar tema"
            >
              {settings.theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
            </button>
            <button
              className="btn btn-icon"
              onClick={handleLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main Content ─────────────────── */}
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-inner">
            <span className="topbar-title">{TAB_LABELS[activeTab]}</span>
            <div className="topbar-actions">
              <span className="badge">
                {settings.regionCode}
              </span>
              <span className="badge">
                {settings.youtubeApiKey ? 'YouTube Live' : 'Demo'}
              </span>
            </div>
          </div>
        </header>

        <main className="main-container">
          {activeTab === 'assistant' && (
            <div className="assistant-screen">
              <div className="assistant-main">
                <AssistantChat
                  context={assistantContext}
                  onSetContext={handleSetAssistantContext}
                  aiProvider={assistantAiProvider}
                  aiModel={resolveAiModel(
                    assistantAiProvider,
                    settings.aiModels?.[assistantAiProvider]
                  )}
                  availableAiProviders={connectedAiProviders}
                  hasAiKey={Boolean(
                    (settings.aiKeys?.[assistantAiProvider] || '').trim()
                  )}
                  onAiProviderChange={handleAiProviderChange}
                  onAiModelChange={handleAiModelChange}
                  onSearchTopic={fetchTopics}
                  onAnalyzeIntent={(message, history) =>
                    fetchAiIntent(
                      message,
                      assistantAiProvider,
                      assistantContext,
                      history
                    )
                  }
                  onGenerateScript={(message, platform, history) =>
                    fetchVideoScript(
                      message,
                      platform,
                      assistantAiProvider,
                      assistantContext,
                      history
                    )
                  }
                  onAnalyzeResults={(q, data, userGoal) =>
                    fetchAiAnalysis(
                      q,
                      assistantAiProvider,
                      buildAiResultsPayload(data),
                      userGoal,
                      assistantContext
                    )
                  }
                  onAnalyzeChannel={handleAnalyzeChannel}
                  onCreateProject={handleCreateProjectFromTopic}
                  onOpenSettings={() => setSettingsOpen(true)}
                  onOpenInTopics={handleSelectNiche}
                  seed={chatSeed}
                />
                <NicheTrends
                  data={nichesData}
                  loading={nichesLoading}
                  onRefresh={fetchNiches}
                  onPickTopic={(q) => setChatSeed({ q, token: Date.now() })}
                />
              </div>
            </div>
          )}

          {activeTab === 'niches' && (
            <NicheExplorer
              data={nichesData}
              loading={nichesLoading}
              onRefresh={fetchNiches}
              onSelectNiche={handleSelectNiche}
            />
          )}

          {activeTab === 'topics' && (
            <TopicFinder
              query={topicQuery}
              order={topicOrder}
              lang={settings.lang}
              regionCode={settings.regionCode}
              data={topicsData}
              loading={topicsLoading}
              onSearch={fetchTopics}
              onLangChange={handleTopicLangChange}
              aiProvider={aiProvider}
              aiModel={resolveAiModel(aiProvider, settings.aiModels?.[aiProvider])}
              aiAnalysis={aiAnalysisData}
              aiLoading={aiAnalysisLoading}
              onAiAnalysis={fetchAiAnalysis}
              onAiProviderChange={handleAiProviderChange}
              onAiModelChange={handleAiModelChange}
              onCreateProject={handleCreateProjectFromTopic}
            />
          )}

          {activeTab === 'workflow' && (
            <WorkflowBoard
              projects={projects}
              onAddProject={handleAddManualProject}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
            />
          )}
        </main>
      </div>

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onSave={(next) => {
            persistSettings(next);
            setTopicsData(null);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            background: 'var(--invert-bg)',
            color: 'var(--invert-fg)',
            padding: '10px 18px',
            fontSize: 13,
            zIndex: 60,
            borderRadius: 'var(--radius-md)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
