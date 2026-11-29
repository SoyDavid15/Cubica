import React, { useCallback, useEffect, useState } from 'react';
import {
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
import { NicheExplorer } from './components/NicheExplorer';
import { TopicFinder } from './components/TopicFinder';
import { WorkflowBoard } from './components/WorkflowBoard';
import { SettingsModal } from './components/SettingsModal';
import {
  AiProvider,
  AiAnalysisApiResponse,
  AppSettings,
  AuthUser,
  NichesApiResponse,
  ThemeMode,
  TopicsApiResponse,
  VideoProject,
  WorkflowStage,
} from './types';

type ActiveTab = 'niches' | 'topics' | 'workflow';

const SETTINGS_KEY = 'mono_yt_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  youtubeApiKey: '',
  regionCode: 'ES',
  lang: 'es',
  theme: 'light',
  aiKeys: {},
  aiModels: {},
};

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
  const [activeTab, setActiveTab] = useState<ActiveTab>('niches');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);

  const [settings, setSettings] = useState<AppSettings>(readLocalSettings);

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

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  // Sesión gestionada por Supabase Auth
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

  // Carga la configuración de la cuenta desde Supabase; si aún no existe,
  // siembra la fila con la configuración local del navegador (migración).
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

  // Guarda la configuración: en localStorage (carga instantánea) y en la
  // cuenta de Supabase (persistente entre dispositivos y sesiones).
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
    ) => {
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
        }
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

  // Cambia el idioma de búsqueda de temas desde la propia sección:
  // persiste en la cuenta y relanza la búsqueda con el idioma elegido.
  const handleTopicLangChange = (lang: string) => {
    persistSettings({ ...settings, lang });
    fetchTopics(topicQuery, topicOrder, lang);
  };

  // Analiza los resultados reales de la búsqueda actual con el modelo de IA
  // elegido, usando la clave y la versión de modelo guardadas en Ajustes.
  const fetchAiAnalysis = useCallback(
    async (query: string, provider: AiProvider) => {
      setAiProvider(provider);
      setAiAnalysisLoading(true);
      try {
        // Resumen compacto de los resultados reales ya obtenidos
        const results = topicsData
          ? {
              youtube: (topicsData.youtube.videos || []).slice(0, 12).map((v) => ({
                title: v.title,
                channel: v.channelTitle,
                views: v.views,
                outlierScore: v.outlierScore,
                viewsPerDay: v.viewsPerDay,
              })),
              reddit: (topicsData.reddit || []).slice(0, 6).map((r) => ({
                title: r.title,
                subreddit: r.subreddit,
                score: r.score,
                comments: r.comments,
              })),
              hackerNews: (topicsData.hackerNews || []).slice(0, 5).map((h) => ({
                title: h.title,
                points: h.points,
                comments: h.comments,
              })),
              suggestions: (topicsData.suggestions || []).slice(0, 12),
              topKeywords: (topicsData.youtube.topKeywords || []).slice(0, 10),
            }
          : {};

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
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as AiAnalysisApiResponse;
          setAiAnalysisData(json);
        } else {
          const err = (await res.json().catch(() => ({}))) as { detail?: string };
          setAiAnalysisData({
            query,
            provider,
            lang: settings.lang,
            summary: '',
            opportunities: [],
            gaps: [],
            keywords: [],
            error: err.detail || 'No se pudo analizar con IA.',
          });
        }
      } catch {
        setAiAnalysisData({
          query,
          provider,
          lang: settings.lang,
          summary: '',
          opportunities: [],
          gaps: [],
          keywords: [],
          error: 'No se pudo contactar con el servidor.',
        });
      } finally {
        setAiAnalysisLoading(false);
      }
    },
    [topicsData, settings.aiKeys, settings.aiModels, settings.lang, settings.regionCode]
  );

  const handleAiProviderChange = (provider: AiProvider) => {
    setAiProvider(provider);
  };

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
        <span className="mono" style={{ fontSize: 12, color: 'var(--fg-muted)' }}>
          VERIFICANDO SESIÓN...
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
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">M/</div>
            <span>MONO STUDIO</span>
          </div>

          <nav className="nav-tabs">
            <button
              className={`nav-tab ${activeTab === 'niches' ? 'active' : ''}`}
              onClick={() => setActiveTab('niches')}
            >
              <Compass size={14} /> Nichos
            </button>
            <button
              className={`nav-tab ${activeTab === 'topics' ? 'active' : ''}`}
              onClick={() => setActiveTab('topics')}
            >
              <Flame size={14} /> Temas Populares
            </button>
            <button
              className={`nav-tab ${activeTab === 'workflow' ? 'active' : ''}`}
              onClick={() => setActiveTab('workflow')}
            >
              <Kanban size={14} /> Flujo ({projects.length})
            </button>
          </nav>

          <div className="topbar-actions">
            <span
              className="mono"
              style={{
                fontSize: 11,
                color: 'var(--fg-muted)',
                paddingRight: 4,
              }}
              title={user.email}
            >
              {user.name}
            </span>
            <button
              className="btn btn-sm"
              onClick={() => setSettingsOpen(true)}
              title="Configurar YouTube API y otras fuentes"
            >
              <Settings size={13} />
              <span>Ajustes</span>
              <span
                className="mono"
                style={{
                  fontSize: 10,
                  paddingLeft: 4,
                  borderLeft: '1px solid var(--border)',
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
              title="Alternar blanco / negro"
              aria-label="Alternar tema"
            >
              {settings.theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <button
              className="btn btn-icon"
              onClick={handleLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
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
          className="mono"
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            background: 'var(--invert-bg)',
            color: 'var(--invert-fg)',
            padding: '10px 16px',
            fontSize: 12,
            zIndex: 60,
            border: '1px solid var(--border-strong)',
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
