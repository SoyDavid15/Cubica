import React, { useState } from 'react';
import { ArrowRight, RefreshCw, Search, TrendingUp } from 'lucide-react';
import { NichesApiResponse } from '../types';

interface NicheExplorerProps {
  data: NichesApiResponse | null;
  loading: boolean;
  onRefresh: () => void;
  onSelectNiche: (query: string) => void;
}

function formatCompact(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

export const NicheExplorer: React.FC<NicheExplorerProps> = ({
  data,
  loading,
  onRefresh,
  onSelectNiche,
}) => {
  const [customQuery, setCustomQuery] = useState('');

  const handleCustomSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (customQuery.trim()) {
      onSelectNiche(customQuery.trim());
    }
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <div className="kicker" style={{ marginBottom: 8 }}>
            DESCUBRIMIENTO
          </div>
          <h1 className="section-title">Explorador de Nichos</h1>
          <p className="section-subtitle">
            Detecta categorías con tracción real y cruza señales de YouTube y
            Wikipedia.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <form onSubmit={handleCustomSearch} className="search-bar">
            <input
              type="text"
              className="input"
              style={{ width: 260 }}
              placeholder="Explorar nicho personalizado…"
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              aria-label="Nicho personalizado"
            />
            <button type="submit" className="btn btn-primary">
              <Search size={14} /> Analizar
            </button>
          </form>
          <button
            className="btn"
            onClick={onRefresh}
            disabled={loading}
            title="Actualizar nichos"
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            Actualizar
          </button>
        </div>
      </div>

      {data?.error && (
        <div className="notice">
          <span>Aviso de YouTube API: {data.error} (mostrando modo Demo)</span>
        </div>
      )}

      {data?.mode === 'demo' && !data.error && (
        <div className="notice">
          <span>
            Modo Demo activo para métricas de YouTube. Agrega tu YouTube Data API
            v3 Key en <strong>Ajustes</strong> para datos en vivo de tu región.
          </span>
          <span className="badge">DEMO + WIKI LIVE</span>
        </div>
      )}

      <div className="split-layout">
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
              gap: 10,
            }}
          >
            <span className="kicker">
              NICHOS DESTACADOS ({data?.niches.length ?? 0})
            </span>
            <span className="badge">REGIÓN {data?.regionCode ?? 'ES'}</span>
          </div>

          <div className="grid-2">
            {(data?.niches ?? []).map((niche) => (
              <div
                key={niche.id}
                className="card card-interactive rise-in"
                onClick={() => onSelectNiche(niche.query)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectNiche(niche.query);
                  }
                }}
              >
                <div className="card-header">
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.02em' }}>
                      {niche.name}
                    </h3>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
                      {niche.query}
                    </span>
                  </div>
                  <span
                    className={`badge ${niche.momentum === 'Viral' ? 'badge-solid' : ''}`}
                  >
                    {niche.momentum}
                  </span>
                </div>

                <div className="metric-row">
                  <div>
                    <div className="metric-label">Vistas Prom.</div>
                    <div className="metric-value">{formatCompact(niche.avgViews)}</div>
                  </div>
                  <div>
                    <div className="metric-label">Engagement</div>
                    <div className="metric-value">{niche.engagementRate}%</div>
                  </div>
                  <div>
                    <div className="metric-label">Competencia</div>
                    <div className="metric-value">{niche.competition}</div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div className="tag-list">
                    {niche.topKeywords.slice(0, 3).map((kw) => (
                      <span
                        key={kw}
                        className="tag-pill"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectNiche(kw);
                        }}
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                  <ArrowRight size={15} style={{ flexShrink: 0 }} />
                </div>
              </div>
            ))}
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
            <span className="kicker">PULSO WIKIPEDIA (LIVE)</span>
            <TrendingUp size={13} />
          </div>

          <div className="list-stack">
            {(data?.wikiTrending ?? []).length === 0 ? (
              <div className="list-item" style={{ color: 'var(--fg-muted)', fontSize: 13 }}>
                {loading
                  ? 'Cargando tendencias…'
                  : 'Sin datos de Wikipedia disponibles en este momento.'}
              </div>
            ) : (
              data?.wikiTrending.map((item) => (
                <div
                  key={item.article}
                  className="list-item"
                  style={{ cursor: 'pointer', alignItems: 'center' }}
                  onClick={() => onSelectNiche(item.article)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <span
                      className="mono"
                      style={{ fontSize: 11, color: 'var(--fg-subtle)', width: 20, flexShrink: 0 }}
                    >
                      {String(item.rank).padStart(2, '0')}
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>{item.article}</span>
                  </div>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
                    {formatCompact(item.views)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
