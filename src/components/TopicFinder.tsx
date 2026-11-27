import React, { useState } from 'react';
import {
  ExternalLink,
  Flame,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { TopicsApiResponse } from '../types';

interface TopicFinderProps {
  query: string;
  order: 'viewCount' | 'relevance' | 'date';
  data: TopicsApiResponse | null;
  loading: boolean;
  onSearch: (nextQuery: string, nextOrder?: 'viewCount' | 'relevance' | 'date') => void;
  onCreateProject: (payload: {
    title: string;
    niche: string;
    sourceLabel: string;
    sourceUrl?: string;
  }) => void;
}

function formatCompact(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

export const TopicFinder: React.FC<TopicFinderProps> = ({
  query,
  order,
  data,
  loading,
  onSearch,
  onCreateProject,
}) => {
  const [input, setInput] = useState(query);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSearch(input.trim(), order);
    }
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 className="section-title">Temas Populares & Outliers</h1>
          <p className="section-subtitle">
            Encuentra los temas que superan el tamaño del canal (Outlier Score) y
            crúzalos con demanda de búsqueda y comunidades.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
        >
          <input
            type="text"
            className="input"
            style={{ width: 280 }}
            placeholder="Ej: automatización ia, finanzas, setup..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <select
            className="select"
            style={{ width: 150 }}
            value={order}
            onChange={(e) =>
              onSearch(
                input.trim() || query,
                e.target.value as 'viewCount' | 'relevance' | 'date'
              )
            }
          >
            <option value="viewCount">Más vistos</option>
            <option value="relevance">Relevancia</option>
            <option value="date">Más recientes</option>
          </select>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Search size={14} /> {loading ? 'Buscando...' : 'Investigar'}
          </button>
        </form>
      </div>

      {data?.youtube.error && (
        <div className="notice">
          <span>YouTube API: {data.youtube.error}</span>
          <span className="badge">FALLBACK DEMO</span>
        </div>
      )}

      {/* Autocomplete & Keywords */}
      {data && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="grid-2">
            <div>
              <div
                className="mono"
                style={{
                  fontSize: 11,
                  color: 'var(--fg-muted)',
                  marginBottom: 8,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Sparkles size={12} /> YOUTUBE AUTOCOMPLETE (BÚSQUEDAS REALES)
              </div>
              <div className="tag-list">
                {data.suggestions.length === 0 ? (
                  <span style={{ fontSize: 12, color: 'var(--fg-muted)' }}>
                    Sin sugerencias para esta consulta.
                  </span>
                ) : (
                  data.suggestions.map((s) => (
                    <button
                      key={s}
                      className="tag-pill"
                      onClick={() => {
                        setInput(s);
                        onSearch(s, order);
                      }}
                    >
                      {s}
                    </button>
                  ))
                )}
              </div>
            </div>

            <div>
              <div
                className="mono"
                style={{ fontSize: 11, color: 'var(--fg-muted)', marginBottom: 8 }}
              >
                PALABRAS CLAVE DOMINANTES EN TÍTULOS
              </div>
              <div className="tag-list">
                {data.youtube.topKeywords.map((kw) => (
                  <span key={kw.word} className="badge">
                    {kw.word} ({kw.count})
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="split-layout">
        {/* YouTube Outliers */}
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}
          >
            <span className="mono" style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
              VIDEOS OUTLIERS EN YOUTUBE ({data?.youtube.videos.length ?? 0})
            </span>
            <span className="badge">
              {data?.youtube.mode === 'live' ? 'YOUTUBE LIVE' : 'YOUTUBE DEMO'}
            </span>
          </div>

          <div className="list-stack">
            {(data?.youtube.videos ?? []).map((video) => (
              <div key={video.id} className="list-item">
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 4,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      className={`badge ${
                        video.outlierScore >= 3 ? 'badge-solid' : ''
                      }`}
                      title="Vistas divididas por suscriptores del canal"
                    >
                      <Flame size={11} /> {video.outlierScore}x OUTLIER
                    </span>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
                      {formatCompact(video.views)} vistas ·{' '}
                      {formatCompact(video.viewsPerDay)}/día
                    </span>
                  </div>

                  <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                    {video.title}
                  </h3>

                  <div
                    className="mono"
                    style={{ fontSize: 11, color: 'var(--fg-muted)' }}
                  >
                    {video.channelTitle} ({formatCompact(video.channelSubscribers)}{' '}
                    subs)
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <a
                    href={video.url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-icon"
                    title="Abrir en YouTube"
                  >
                    <ExternalLink size={13} />
                  </a>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() =>
                      onCreateProject({
                        title: video.title,
                        niche: data?.query || query,
                        sourceLabel: `YouTube ${video.outlierScore}x`,
                        sourceUrl: video.url,
                      })
                    }
                  >
                    <Plus size={13} /> Al flujo
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Reddit & Hacker News */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <span className="mono" style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
                REDDIT HOT ({data?.reddit.length ?? 0})
              </span>
              <MessageSquare size={13} />
            </div>

            <div className="list-stack">
              {(data?.reddit ?? []).length === 0 ? (
                <div className="list-item" style={{ color: 'var(--fg-muted)' }}>
                  Sin hilos recientes en Reddit para esta búsqueda.
                </div>
              ) : (
                data?.reddit.slice(0, 6).map((post) => (
                  <div key={post.id} className="list-item">
                    <div style={{ flex: 1 }}>
                      <div
                        className="mono"
                        style={{
                          fontSize: 11,
                          color: 'var(--fg-muted)',
                          marginBottom: 3,
                        }}
                      >
                        r/{post.subreddit} · ↑{formatCompact(post.score)} ·{' '}
                        {post.comments} com.
                      </div>
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: 13, fontWeight: 500 }}
                      >
                        {post.title}
                      </a>
                    </div>
                    <button
                      className="btn btn-sm"
                      onClick={() =>
                        onCreateProject({
                          title: post.title,
                          niche: data?.query || query,
                          sourceLabel: `r/${post.subreddit}`,
                          sourceUrl: post.url,
                        })
                      }
                      title="Guardar tema en el flujo"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <span className="mono" style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
                HACKER NEWS ({data?.hackerNews.length ?? 0})
              </span>
              <span className="badge">TECH PULSE</span>
            </div>

            <div className="list-stack">
              {(data?.hackerNews ?? []).length === 0 ? (
                <div className="list-item" style={{ color: 'var(--fg-muted)' }}>
                  Sin historias recientes en Hacker News.
                </div>
              ) : (
                data?.hackerNews.slice(0, 5).map((hn) => (
                  <div key={hn.id} className="list-item">
                    <div style={{ flex: 1 }}>
                      <div
                        className="mono"
                        style={{
                          fontSize: 11,
                          color: 'var(--fg-muted)',
                          marginBottom: 3,
                        }}
                      >
                        ▲ {hn.points} pts · {hn.comments} com.
                      </div>
                      <a
                        href={hn.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: 13, fontWeight: 500 }}
                      >
                        {hn.title}
                      </a>
                    </div>
                    <button
                      className="btn btn-sm"
                      onClick={() =>
                        onCreateProject({
                          title: hn.title,
                          niche: data?.query || query,
                          sourceLabel: 'Hacker News',
                          sourceUrl: hn.url,
                        })
                      }
                      title="Guardar tema en el flujo"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
