import React, { useState } from 'react';
import {
  Bot,
  ExternalLink,
  Flame,
  Globe2,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { LANGUAGES } from '../lib/languages';
import { AI_MODEL_CATALOG } from '../lib/aiModels';
import {
  AiAnalysisApiResponse,
  AiProvider,
  TopicsApiResponse,
} from '../types';

interface TopicFinderProps {
  query: string;
  order: 'viewCount' | 'relevance' | 'date';
  lang: string;
  regionCode: string;
  data: TopicsApiResponse | null;
  loading: boolean;
  onSearch: (nextQuery: string, nextOrder?: 'viewCount' | 'relevance' | 'date') => void;
  onLangChange: (lang: string) => void;
  aiProvider: AiProvider;
  aiModel: string;
  aiAnalysis: AiAnalysisApiResponse | null;
  aiLoading: boolean;
  onAiAnalysis: (query: string, provider: AiProvider) => void;
  onAiProviderChange: (provider: AiProvider) => void;
  onAiModelChange: (provider: AiProvider, model: string) => void;
  onCreateProject: (payload: {
    title: string;
    niche: string;
    sourceLabel: string;
    sourceUrl?: string;
  }) => void;
}

const AI_PROVIDERS: Array<{ id: AiProvider; label: string }> = [
  { id: 'openai', label: 'OpenAI' },
  { id: 'anthropic', label: 'Anthropic' },
  { id: 'gemini', label: 'Gemini' },
  { id: 'deepseek', label: 'DeepSeek' },
  { id: 'groq', label: 'Groq' },
  { id: 'nvidia', label: 'NVIDIA NIM' },
];

function formatCompact(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

export const TopicFinder: React.FC<TopicFinderProps> = ({
  query,
  order,
  lang,
  regionCode,
  data,
  loading,
  onSearch,
  onLangChange,
  aiProvider,
  aiModel,
  aiAnalysis,
  aiLoading,
  onAiAnalysis,
  onAiProviderChange,
  onAiModelChange,
  onCreateProject,
}) => {
  const [input, setInput] = useState(query);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSearch(input.trim(), order);
    }
  };

  const activeQuery = data?.query || query;
  const hasResults =
    (data?.youtube.videos.length ?? 0) > 0 ||
    (data?.reddit.length ?? 0) > 0 ||
    (data?.hackerNews.length ?? 0) > 0;
  const modelOptions = AI_MODEL_CATALOG[aiProvider] ?? [];

  return (
    <div>
      <div className="section-header">
        <div>
          <div className="kicker" style={{ marginBottom: 8 }}>
            INVESTIGACIÓN DE TEMAS
          </div>
          <h1 className="section-title">Temas Populares & Outliers</h1>
          <p className="section-subtitle">
            Busca un tema y encuentra los videos que superan el tamaño de su
            canal (Outlier Score), cruzados con demanda de búsqueda y
            comunidades. La IA analiza estos resultados y te dice sobre qué
            hablar.
          </p>
        </div>
      </div>

      {/* Buscador principal */}
      <form
        onSubmit={handleSubmit}
        className="topic-search"
        role="search"
        aria-label="Buscar temas populares"
      >
        <div className="topic-search-input">
          <Search size={16} style={{ flexShrink: 0, color: 'var(--fg-muted)' }} />
          <input
            type="text"
            className="topic-search-field"
            placeholder="Busca un tema: videojuegos, star wars, automatización ia, finanzas…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Tema a investigar"
          />
        </div>

        <div className="topic-search-controls">
          <label className="topic-search-select">
            <span className="kicker">Orden</span>
            <select
              className="select"
              value={order}
              onChange={(e) =>
                onSearch(
                  input.trim() || query,
                  e.target.value as 'viewCount' | 'relevance' | 'date'
                )
              }
              aria-label="Ordenar resultados"
            >
              <option value="viewCount">Más populares</option>
              <option value="relevance">Relevancia</option>
              <option value="date">Más recientes</option>
            </select>
          </label>

          <label className="topic-search-select">
            <span className="kicker">
              <Globe2 size={11} style={{ display: 'inline', marginRight: 4 }} />
              Idioma
            </span>
            <select
              className="select"
              value={lang}
              onChange={(e) => onLangChange(e.target.value)}
              aria-label="Buscar temas por idioma"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Search size={14} /> {loading ? 'Buscando…' : 'Buscar temas'}
          </button>
        </div>
      </form>

      {data?.youtube.error && (
        <div className="notice">
          <span>YouTube API: {data.youtube.error}</span>
          <span className="badge">FALLBACK DEMO</span>
        </div>
      )}

      {/* Análisis IA de los resultados reales */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 14,
          }}
        >
          <div
            className="kicker"
            style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}
          >
            <Bot size={13} /> ANÁLISIS IA DE LOS RESULTADOS
            <span className="badge">EN {lang.toUpperCase()}</span>
            {aiAnalysis?.model && !aiAnalysis.error && (
              <span className="badge">
                {aiAnalysis.provider} · {aiAnalysis.model}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              className="select"
              value={aiProvider}
              onChange={(e) => onAiProviderChange(e.target.value as AiProvider)}
              aria-label="Proveedor de IA"
              style={{ minWidth: 120 }}
            >
              {AI_PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <select
              className="select"
              value={aiModel}
              onChange={(e) => onAiModelChange(aiProvider, e.target.value)}
              aria-label="Versión del modelo"
              style={{ minWidth: 190 }}
            >
              {modelOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onAiAnalysis(activeQuery, aiProvider)}
              disabled={aiLoading || !activeQuery.trim()}
              title={
                hasResults
                  ? 'La IA analiza los resultados de esta búsqueda'
                  : 'Busca un tema primero para tener resultados que analizar'
              }
            >
              <Sparkles size={14} /> {aiLoading ? 'Analizando…' : 'Analizar con IA'}
            </button>
          </div>
        </div>

        {aiAnalysis?.error && (
          <div className="notice" style={{ marginBottom: 0 }}>
            <span>IA ({aiAnalysis.provider}): {aiAnalysis.error}</span>
          </div>
        )}

        {!aiAnalysis?.error && (
          <>
            {aiLoading ? (
              <div
                className="list-item"
                style={{ color: 'var(--fg-muted)', fontSize: 13 }}
              >
                {aiProvider.toUpperCase()} está analizando los resultados de "
                {activeQuery}"…
              </div>
            ) : !aiAnalysis ? (
              <div
                className="list-item"
                style={{ color: 'var(--fg-muted)', fontSize: 13 }}
              >
                {hasResults
                  ? 'Pulsa "Analizar con IA" y el modelo examinará estos resultados para decirte sobre qué puedes hablar.'
                  : 'Busca un tema (p. ej. "star wars" o "videojuegos") y la IA analizará los resultados para proponer de qué hablar.'}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {aiAnalysis.summary && (
                  <p style={{ fontSize: 13, margin: 0, lineHeight: 1.55 }}>
                    {aiAnalysis.summary}
                  </p>
                )}

                {(aiAnalysis.opportunities.length ?? 0) > 0 && (
                  <div>
                    <div className="kicker" style={{ marginBottom: 10 }}>
                      SOBRE QUÉ PUEDES HABLAR ({aiAnalysis.opportunities.length})
                    </div>
                    <div className="list-stack">
                      {aiAnalysis.opportunities.map((topic, index) => (
                        <div key={`${topic.title}-${index}`} className="list-item">
                          <div style={{ flex: 1, minWidth: 0 }}>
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
                                className={`badge ${topic.demand === 'Alta' ? 'badge-solid' : ''}`}
                                title="Demanda estimada por el modelo"
                              >
                                DEMANDA {topic.demand.toUpperCase()}
                              </span>
                              {topic.channelFit && (
                                <span
                                  className={`badge ${topic.channelFit === 'Alta' ? 'badge-solid' : ''}`}
                                  title="Encaje estimado con tu canal"
                                >
                                  ENCAJE {topic.channelFit.toUpperCase()}
                                </span>
                              )}
                              <span
                                className="mono"
                                style={{ fontSize: 11, color: 'var(--fg-muted)' }}
                              >
                                #{index + 1}
                              </span>
                            </div>

                            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                              {topic.title}
                            </h3>

                            {topic.angle && (
                              <p
                                style={{
                                  fontSize: 12,
                                  margin: '0 0 4px',
                                  color: 'var(--fg)',
                                }}
                              >
                                {topic.angle}
                              </p>
                            )}

                            {topic.why && (
                              <p
                                style={{
                                  fontSize: 11,
                                  margin: '0 0 4px',
                                  color: 'var(--fg-muted)',
                                }}
                              >
                                {topic.why}
                              </p>
                            )}

                            {topic.evidence && (
                              <p
                                className="mono"
                                style={{
                                  fontSize: 10.5,
                                  margin: '0 0 6px',
                                  color: 'var(--fg-muted)',
                                }}
                              >
                                DATO: {topic.evidence}
                              </p>
                            )}

                            {topic.keywords.length > 0 && (
                              <div className="tag-list">
                                {topic.keywords.map((kw) => (
                                  <button
                                    key={kw}
                                    className="tag-pill"
                                    onClick={() => {
                                      setInput(kw);
                                      onSearch(kw, order);
                                    }}
                                  >
                                    {kw}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() =>
                                onCreateProject({
                                  title: topic.title,
                                  niche: aiAnalysis?.query || query,
                                  sourceLabel: `IA · ${aiAnalysis?.provider || aiProvider}`,
                                })
                              }
                              title="Guardar tema en el flujo"
                            >
                              <Plus size={13} /> Al flujo
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {((aiAnalysis.gaps.length ?? 0) > 0 ||
                  (aiAnalysis.keywords.length ?? 0) > 0) && (
                  <div className="grid-2">
                    {aiAnalysis.gaps.length > 0 && (
                      <div>
                        <div className="kicker" style={{ marginBottom: 8 }}>
                          HUECOS DETECTADOS
                        </div>
                        <ul
                          style={{
                            margin: 0,
                            paddingLeft: 18,
                            fontSize: 12,
                            lineHeight: 1.7,
                          }}
                        >
                          {aiAnalysis.gaps.map((gap) => (
                            <li key={gap}>{gap}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {aiAnalysis.keywords.length > 0 && (
                      <div>
                        <div className="kicker" style={{ marginBottom: 8 }}>
                          TÉRMINOS EMERGENTES
                        </div>
                        <div className="tag-list">
                          {aiAnalysis.keywords.map((kw) => (
                            <button
                              key={kw}
                              className="tag-pill"
                              onClick={() => {
                                setInput(kw);
                                onSearch(kw, order);
                              }}
                            >
                              {kw}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Autocomplete & Keywords */}
      {data && (
        <div className="card card-inset" style={{ marginBottom: 20 }}>
          <div className="grid-2">
            <div>
              <div
                className="kicker"
                style={{
                  marginBottom: 10,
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
              <div className="kicker" style={{ marginBottom: 10 }}>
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
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <span className="kicker">
              VIDEOS OUTLIERS ({data?.youtube.videos.length ?? 0})
            </span>
            <span style={{ display: 'flex', gap: 6 }}>
              <span className="badge">IDIOMA {lang.toUpperCase()}</span>
              <span className="badge">REGIÓN {regionCode}</span>
              <span className="badge">
                {data?.youtube.mode === 'live' ? 'YOUTUBE LIVE' : 'YOUTUBE DEMO'}
              </span>
            </span>
          </div>

          <div className="list-stack">
            {(data?.youtube.videos ?? []).length === 0 ? (
              <div
                className="list-item"
                style={{ color: 'var(--fg-muted)', fontSize: 13 }}
              >
                {loading
                  ? 'Buscando temas…'
                  : 'Sin resultados para esta búsqueda. Prueba otro tema u otro idioma.'}
              </div>
            ) : (
              data?.youtube.videos.map((video) => (
                <div key={video.id} className="list-item">
                  <div style={{ flex: 1, minWidth: 0 }}>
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
                        className={`badge ${video.outlierScore >= 3 ? 'badge-solid' : ''}`}
                        title="Vistas divididas por suscriptores del canal"
                      >
                        <Flame size={11} /> {video.outlierScore}x OUTLIER
                      </span>
                      <span
                        className="mono"
                        style={{ fontSize: 11, color: 'var(--fg-muted)' }}
                      >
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
                      {video.channelTitle} ({formatCompact(video.channelSubscribers)} subs)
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
              ))
            )}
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
              <span className="kicker">REDDIT HOT ({data?.reddit.length ?? 0})</span>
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
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        className="mono"
                        style={{
                          fontSize: 11,
                          color: 'var(--fg-muted)',
                          marginBottom: 3,
                        }}
                      >
                        r/{post.subreddit} · {formatCompact(post.score)} · {post.comments} com.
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
              <span className="kicker">HACKER NEWS ({data?.hackerNews.length ?? 0})</span>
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
                    <div style={{ flex: 1, minWidth: 0 }}>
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
