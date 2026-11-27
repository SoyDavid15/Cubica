import React, { useState } from 'react';
import { Check, Key, X } from 'lucide-react';
import { apiUrl } from '../lib/api';
import { AppSettings } from '../types';

interface SettingsModalProps {
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const handleTestKey = async () => {
    if (!draft.youtubeApiKey.trim()) {
      setTestResult({ ok: false, message: 'Ingresa una clave primero.' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(apiUrl('/api/test-youtube-key'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: draft.youtubeApiKey.trim() }),
      });
      const data = (await res.json()) as { valid: boolean; message: string };
      setTestResult({ ok: data.valid, message: data.message });
    } catch {
      setTestResult({ ok: false, message: 'No se pudo contactar al servidor.' });
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      youtubeApiKey: draft.youtubeApiKey.trim(),
    });
    onClose();
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 600 }}>
              Configuración de APIs
            </h2>
            <p style={{ fontSize: 12, color: 'var(--fg-muted)', marginTop: 2 }}>
              Conecta YouTube Data API v3 y ajusta tu región de búsqueda.
            </p>
          </div>
          <button className="btn btn-icon" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontWeight: 600,
                marginBottom: 6,
              }}
            >
              <Key size={13} /> YOUTUBE DATA API V3 KEY
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="password"
                className="input mono"
                placeholder="AIzaSy..."
                value={draft.youtubeApiKey}
                onChange={(e) =>
                  setDraft({ ...draft, youtubeApiKey: e.target.value })
                }
              />
              <button
                type="button"
                className="btn"
                onClick={handleTestKey}
                disabled={testing}
              >
                {testing ? 'Probando...' : 'Probar'}
              </button>
            </div>
            {testResult && (
              <p
                className="mono"
                style={{
                  fontSize: 11,
                  marginTop: 6,
                  color: testResult.ok ? 'var(--fg)' : 'var(--fg-muted)',
                }}
              >
                {testResult.ok ? '✓ ' : '✕ '}
                {testResult.message}
              </p>
            )}
            <p style={{ fontSize: 11, color: 'var(--fg-muted)', marginTop: 6 }}>
              Sin clave, la app funciona en modo Demo para YouTube y usa datos en
              vivo de YouTube Suggest, Reddit, Hacker News y Wikipedia.
            </p>
          </div>

          <div className="grid-2">
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 6,
                }}
              >
                REGIÓN (PAÍS)
              </label>
              <select
                className="select"
                value={draft.regionCode}
                onChange={(e) =>
                  setDraft({ ...draft, regionCode: e.target.value })
                }
              >
                <option value="ES">España (ES)</option>
                <option value="MX">México (MX)</option>
                <option value="US">Estados Unidos (US)</option>
                <option value="AR">Argentina (AR)</option>
                <option value="CO">Colombia (CO)</option>
                <option value="CL">Chile (CL)</option>
              </select>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 6,
                }}
              >
                IDIOMA DE BÚSQUEDA
              </label>
              <select
                className="select"
                value={draft.lang}
                onChange={(e) => setDraft({ ...draft, lang: e.target.value })}
              >
                <option value="es">Español (es)</option>
                <option value="en">Inglés (en)</option>
              </select>
            </div>
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border)',
              paddingTop: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fg-muted)' }}>
              FUENTES INTEGRADAS
            </div>
            <div className="tag-list">
              <span className="badge badge-solid">YouTube Suggest (Live)</span>
              <span className="badge badge-solid">Reddit JSON (Live)</span>
              <span className="badge badge-solid">Hacker News (Live)</span>
              <span className="badge badge-solid">Wikipedia Trends (Live)</span>
              <span className="badge">
                YouTube Data v3 ({draft.youtubeApiKey ? 'Configurada' : 'Demo'})
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={14} /> Guardar cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
