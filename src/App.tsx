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
import { AuthScreen } from './components/AuthScreen';
import { NicheExplorer } from './components/NicheExplorer';
import { TopicFinder } from './components/TopicFinder';
import { WorkflowBoard } from './components/WorkflowBoard';
import { SettingsModal } from './components/SettingsModal';
import {
  AppSettings,
  AuthUser,
  NichesApiResponse,
  TopicsApiResponse,
  VideoProject,
} from './types';

type ActiveTab = 'niches' | 'topics' | 'workflow';

const SETTINGS_KEY = 'mono_yt_settings_v1';
const TOKEN_KEY = 'mono_yt_token_v1';

const DEFAULT_SETTINGS: AppSettings = {
  youtubeApiKey: '',
  regionCode: 'ES',
  lang: 'es',
  theme: 'light',
};

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('niches');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_KEY)
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [projects, setProjects] = useState<VideoProject[]>([]);
  const [nichesData, setNichesData] = useState<NichesApiResponse | null>(null);
  const [nichesLoading, setNichesLoading] = useState(false);

  const [topicQuery, setTopicQuery] = useState('inteligencia artificial');
  const [topicOrder, setTopicOrder] = useState<'viewCount' | 'relevance' | 'date'>('viewCount');
  const [topicsData, setTopicsData] = useState<TopicsApiResponse | null>(null);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setProjects([]);
  }, []);

  useEffect(() => {
    if (!token) {
      setAuthChecking(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(apiUrl('/api/auth/me'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          if (!cancelled) handleLogout();
          return;
        }
        const me = (await res.json()) as AuthUser;
        if (!cancelled) {
          setUser(me);
        }
      } catch {
        if (!cancelled) handleLogout();
      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, handleLogout]);

  const fetchProjects = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(apiUrl('/api/projects'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const list = (await res.json()) as VideoProject[];
        setProjects(list);
      }
    } catch {
      // ignore transient network errors
    }
  }, [token]);

  useEffect(() => {
    if (user && token) {
      fetchProjects();
    }
  }, [user, token, fetchProjects]);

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
    async (q: string, ord: 'viewCount' | 'relevance' | 'date' = topicOrder) => {
      setTopicsLoading(true);
      setTopicQuery(q);
      setTopicOrder(ord);
      try {
        const headers: Record<string, string> = {};
        if (settings.youtubeApiKey) {
          headers['x-youtube-api-key'] = settings.youtubeApiKey;
        }
        const res = await fetch(
          apiUrl(
            `/api/topics?q=${encodeURIComponent(q)}&region=${encodeURIComponent(
              settings.regionCode
            )}&lang=${encodeURIComponent(settings.lang)}&order=${ord}`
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

  const handleCreateProjectFromTopic = async (payload: {
    title: string;
    niche: string;
    sourceLabel: string;
    sourceUrl?: string;
  }) => {
    if (!token) return;
    try {
      const res = await fetch(apiUrl('/api/projects'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: payload.title,
          niche: payload.niche,
          stage: 'idea',
          sourceLabel: payload.sourceLabel,
          sourceUrl: payload.sourceUrl ?? null,
        }),
      });
      if (res.ok) {
        const created = (await res.json()) as VideoProject;
        setProjects((prev) => [created, ...prev]);
        showToast('Tema guardado en PostgreSQL');
      }
    } catch {
      showToast('Error al guardar el proyecto');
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
    setProjects((prev) =>
      prev.map((p) =>
        p.id === updated.id ? { ...updated, updatedAt: new Date().toISOString() } : p
      )
    );
    if (!token) return;
    try {
      await fetch(apiUrl(`/api/projects/${encodeURIComponent(updated.id)}`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updated),
      });
    } catch {
      // ignore transient network errors
    }
  };

  const handleDeleteProject = async (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (token) {
      await fetch(apiUrl(`/api/projects/${encodeURIComponent(id)}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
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

  if (!user || !token) {
    return (
      <AuthScreen
        theme={settings.theme}
        onToggleTheme={() =>
          setSettings((s) => ({
            ...s,
            theme: s.theme === 'light' ? 'dark' : 'light',
          }))
        }
        onAuthenticated={(newToken, authUser) => {
          localStorage.setItem(TOKEN_KEY, newToken);
          setToken(newToken);
          setUser(authUser);
        }}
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
              <span>APIs</span>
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
                setSettings((s) => ({
                  ...s,
                  theme: s.theme === 'light' ? 'dark' : 'light',
                }))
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
            data={topicsData}
            loading={topicsLoading}
            onSearch={fetchTopics}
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
            setSettings(next);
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
