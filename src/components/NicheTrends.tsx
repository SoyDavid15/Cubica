import React, { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Flame,
  Globe2,
  RefreshCw,
  Search,
  TrendingUp,
} from 'lucide-react';
import { NichesApiResponse } from '../types';

interface NicheTrendsProps {
  data: NichesApiResponse | null;
  loading: boolean;
  onRefresh: () => void;
  /** El usuario pulsa un tema: el asistente lo investiga en el chat. */
  onPickTopic: (q: string) => void;
  activeQuery?: string | null;
  researching?: boolean;
}

function formatCompact(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace('.', ',')} M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace('.', ',')} K`;
  return String(num);
}

export const NicheTrends: React.FC<NicheTrendsProps> = ({
  data,
  loading,
  onRefresh,
  onPickTopic,
  activeQuery,
  researching = false,
}) => {
  const [activeTab, setActiveTab] = useState<'niches' | 'global'>('niches');
  const niches = (data?.niches ?? []).slice(0, 5);
  const wiki = (data?.wikiTrending ?? []).slice(0, 8);

  const topicState = (query: string) => {
    const selected = activeQuery === query;
    return {
      selected,
      loading: selected && researching,
    };
  };

  const TopicAction = ({ query }: { query: string }) => {
    const state = topicState(query);
    if (state.loading) return <RefreshCw size={13} className="spin" aria-hidden="true" />;
    if (state.selected) return <Check size={13} aria-hidden="true" />;
    return <ArrowUpRight size={13} aria-hidden="true" />;
  };

  return (
    <aside className="trends-panel" aria-label="Temas más buscados">
      <div className="trends-head">
        <div>
          <h2>Temas más buscados</h2>
          <p>Elige uno y lo investigamos en el chat.</p>
        </div>
        <button
          className="btn btn-sm btn-icon"
          onClick={onRefresh}
          disabled={loading}
          title="Actualizar temas"
          aria-label="Actualizar temas"
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
        </button>
      </div>

      <div className="trends-toolbar">
        <div className="trends-tabs" role="tablist" aria-label="Fuente de tendencias">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'niches'}
            aria-controls="trends-niches"
            className={activeTab === 'niches' ? 'active' : ''}
            onClick={() => setActiveTab('niches')}
          >
            <Flame size={13} /> Por nicho
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'global'}
            aria-controls="trends-global"
            className={activeTab === 'global' ? 'active' : ''}
            onClick={() => setActiveTab('global')}
          >
            <Globe2 size={13} /> Pulso global
          </button>
        </div>
        <span className="trend-region" title="Región configurada para las tendencias">
          {data?.regionCode ?? 'ES'}
        </span>
      </div>

      <div className="trends-scroll">
        {activeTab === 'niches' && (
          <div id="trends-niches" role="tabpanel" className="trends-tabpanel">
            <div className="trends-source-note">
              <Search size={13} />
              <span>Búsquedas relacionadas y señales de YouTube.</span>
              <span className="badge">{data?.mode === 'live' ? 'EN VIVO' : 'DEMO'}</span>
            </div>

            {loading && niches.length === 0 && (
              <div className="trends-skeletons" aria-label="Cargando tendencias" role="status">
                {[0, 1, 2, 3].map((item) => (
                  <div className="trend-skeleton" key={item}>
                    <span />
                    <span />
                    <span />
                  </div>
                ))}
              </div>
            )}

            {niches.length === 0 && !loading && (
              <div className="trends-empty">
                <TrendingUp size={20} />
                <strong>No hay temas disponibles</strong>
                <p>Actualiza el panel para volver a consultar las tendencias.</p>
                <button className="btn btn-sm" onClick={onRefresh}>
                  <RefreshCw size={12} /> Actualizar
                </button>
              </div>
            )}

            {niches.map((niche, index) => {
              const nicheState = topicState(niche.query);
              return (
                <section key={niche.id} className="trend-group">
                  <div className="trend-group-heading">
                    <button
                      className={`trend-group-head ${nicheState.selected ? 'selected' : ''}`}
                      onClick={() => onPickTopic(niche.query)}
                      disabled={researching}
                      title={`Investigar “${niche.query}” en el chat`}
                      aria-label={`Investigar el nicho ${niche.name}`}
                    >
                      <span className="trend-position">{String(index + 1).padStart(2, '0')}</span>
                      <span className="trend-name">{niche.name}</span>
                      <TopicAction query={niche.query} />
                    </button>
                    <span
                      className={`momentum-label ${niche.momentum === 'Viral' ? 'viral' : ''}`}
                    >
                      {niche.momentum}
                    </span>
                  </div>

                  <div className="trend-keywords" aria-label={`Búsquedas relacionadas con ${niche.name}`}>
                    {niche.topKeywords.slice(0, 4).map((kw) => {
                      const state = topicState(kw);
                      return (
                        <button
                          key={kw}
                          className={`trend-keyword ${state.selected ? 'selected' : ''}`}
                          onClick={() => onPickTopic(kw)}
                          disabled={researching}
                          title={`Investigar “${kw}” en el chat`}
                          aria-pressed={state.selected}
                        >
                          <span>{kw}</span>
                          <TopicAction query={kw} />
                        </button>
                      );
                    })}
                  </div>
                  <div className="trend-meta">
                    <span>{formatCompact(niche.avgViews)} vistas medias</span>
                    <span>{String(niche.engagementRate).replace('.', ',')}% interacción</span>
                    <span>Competencia {niche.competition.toLowerCase()}</span>
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {activeTab === 'global' && (
          <div id="trends-global" role="tabpanel" className="trends-tabpanel">
            <div className="trends-source-note">
              <Globe2 size={13} />
              <span>Artículos más visitados hoy en Wikipedia.</span>
              <span className="badge">EN VIVO</span>
            </div>

            {loading && wiki.length === 0 && (
              <div className="trends-skeletons" aria-label="Cargando pulso global" role="status">
                {[0, 1, 2, 3, 4].map((item) => (
                  <div className="wiki-skeleton" key={item} />
                ))}
              </div>
            )}

            {wiki.length === 0 && !loading && (
              <div className="trends-empty">
                <Globe2 size={20} />
                <strong>Sin datos globales</strong>
                <p>No pudimos cargar el pulso de Wikipedia. Inténtalo de nuevo.</p>
                <button className="btn btn-sm" onClick={onRefresh}>
                  <RefreshCw size={12} /> Actualizar
                </button>
              </div>
            )}

            <div className="trend-wiki-list">
              {wiki.map((item) => {
                const state = topicState(item.article);
                return (
                  <button
                    key={item.article}
                    className={`trend-wiki-row ${state.selected ? 'selected' : ''}`}
                    onClick={() => onPickTopic(item.article)}
                    disabled={researching}
                    title={`Investigar “${item.article}” en el chat`}
                    aria-pressed={state.selected}
                  >
                    <span className="mono trend-rank">{String(item.rank).padStart(2, '0')}</span>
                    <span className="trend-wiki-copy">
                      <span className="trend-wiki-name">{item.article}</span>
                      <span className="trend-dim">{formatCompact(item.views)} visitas</span>
                    </span>
                    <TopicAction query={item.article} />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
