import React, { useState } from 'react';
import { Bot, Check, Eye, EyeOff, Key, X } from 'lucide-react';
import { apiUrl } from '../lib/api';
import { AI_MODEL_CATALOG } from '../lib/aiModels';
import { AiProvider, AppSettings } from '../types';

interface SettingsModalProps {
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onClose: () => void;
}

type Tab = 'youtube' | 'ai';

const AI_PROVIDERS: Array<{
  id: AiProvider;
  label: string;
  placeholder: string;
  console: string;
}> = [
  { id: 'openai', label: 'OpenAI — GPT', placeholder: 'sk-...', console: 'platform.openai.com' },
  {
    id: 'anthropic',
    label: 'Anthropic — Claude',
    placeholder: 'sk-ant-...',
    console: 'console.anthropic.com',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    placeholder: 'AIza...',
    console: 'aistudio.google.com',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    placeholder: 'sk-...',
    console: 'platform.deepseek.com',
  },
  { id: 'groq', label: 'Groq — Llama', placeholder: 'gsk_...', console: 'console.groq.com' },
  {
    id: 'nvidia',
    label: 'NVIDIA NIM — Nemotron',
    placeholder: 'nvapi-...',
    console: 'build.nvidia.com',
  },
];

const KeyField: React.FC<{
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}> = ({ label, placeholder, value, onChange }) => {
  const [visible, setVisible] = useState(false);
  const connected = Boolean(value.trim());

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 6,
          gap: 8,
        }}
      >
        <label style={{ fontSize: 12, fontWeight: 600 }}>{label}</label>
        <span
          className="mono"
          style={{ fontSize: 10, color: 'var(--fg-muted)', whiteSpace: 'nowrap' }}
        >
          {connected ? '● CONECTADA' : '○ VACÍA'}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type={visible ? 'text' : 'password'}
          className="input mono"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ flex: 1 }}
          autoComplete="off"
        />
        <button
          type="button"
          className="btn btn-icon"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ocultar clave' : 'Mostrar clave'}
          title={visible ? 'Ocultar clave' : 'Mostrar clave'}
        >
          {visible ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>
    </div>
  );
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onSave,
  onClose,
}) => {
  const [tab, setTab] = useState<Tab>('youtube');
  const [draft, setDraft] = useState<AppSettings>({
    ...settings,
    aiKeys: { ...(settings.aiKeys ?? {}) },
    aiModels: { ...(settings.aiModels ?? {}) },
  });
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
    const trimmedAiKeys: AppSettings['aiKeys'] = {};
    for (const [key, value] of Object.entries(draft.aiKeys ?? {})) {
      const v = (value || '').trim();
      if (v) trimmedAiKeys[key as AiProvider] = v;
    }
    onSave({
      ...draft,
      youtubeApiKey: draft.youtubeApiKey.trim(),
      aiKeys: trimmedAiKeys,
      aiModels: { ...(draft.aiModels ?? {}) },
    });
    onClose();
  };

  const connectedAiCount = AI_PROVIDERS.filter(
    (p) => (draft.aiKeys?.[p.id] || '').trim()
  ).length;

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 600 }}>Ajustes</h2>
            <p style={{ fontSize: 12, color: 'var(--fg-muted)', marginTop: 2 }}>
              Conecta YouTube Data API v3 y tus modelos de IA. Todo se guarda
              en tu cuenta.
            </p>
          </div>
          <button className="btn btn-icon" onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        {/* Pestañas */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            padding: 3,
            background: 'var(--bg-subtle)',
            marginBottom: 18,
          }}
        >
          <button
            type="button"
            className={`nav-tab ${tab === 'youtube' ? 'active' : ''}`}
            style={{ justifyContent: 'center', padding: '8px 12px' }}
            onClick={() => setTab('youtube')}
          >
            <Key size={13} style={{ marginRight: 6 }} /> YouTube
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === 'ai' ? 'active' : ''}`}
            style={{ justifyContent: 'center', padding: '8px 12px' }}
            onClick={() => setTab('ai')}
          >
            <Bot size={13} style={{ marginRight: 6 }} /> Modelos de IA
            {connectedAiCount > 0 && (
              <span className="mono" style={{ fontSize: 10, marginLeft: 6 }}>
                ({connectedAiCount})
              </span>
            )}
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          {tab === 'youtube' && (
            <>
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
                    autoComplete="off"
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
                  Sin clave, la app funciona en modo Demo para YouTube y usa
                  datos en vivo de YouTube Suggest, Reddit, Hacker News y
                  Wikipedia.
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
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--fg-muted)',
                  }}
                >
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
            </>
          )}

          {tab === 'ai' && (
            <>
              <p style={{ fontSize: 12, color: 'var(--fg-muted)', margin: 0 }}>
                Conecta uno o varios modelos para generar los <strong>temas más
                buscados por nicho</strong> en la sección Temas Populares. Las
                claves se guardan cifradas en tránsito (HTTPS) y asociadas solo
                a tu usuario.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {AI_PROVIDERS.map((provider) => (
                  <div
                    key={provider.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                      borderBottom: '1px solid var(--border)',
                      paddingBottom: 14,
                    }}
                  >
                    <KeyField
                      label={provider.label}
                      placeholder={provider.placeholder}
                      value={draft.aiKeys?.[provider.id] || ''}
                      onChange={(value) =>
                        setDraft({
                          ...draft,
                          aiKeys: { ...(draft.aiKeys ?? {}), [provider.id]: value },
                        })
                      }
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        className="mono"
                        style={{ fontSize: 10, color: 'var(--fg-muted)', whiteSpace: 'nowrap' }}
                      >
                        VERSIÓN DEL MODELO
                      </span>
                      <select
                        className="select"
                        style={{ flex: 1 }}
                        value={draft.aiModels?.[provider.id] || ''}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            aiModels: {
                              ...(draft.aiModels ?? {}),
                              [provider.id]: e.target.value,
                            },
                          })
                        }
                        aria-label={`Modelo de ${provider.label}`}
                      >
                        {(AI_MODEL_CATALOG[provider.id] || []).map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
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
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--fg-muted)',
                  }}
                >
                  CONSEJO
                </div>
                <p style={{ fontSize: 11, color: 'var(--fg-muted)', margin: 0 }}>
                  Con una sola clave activa basta. NVIDIA NIM ofrece una capa
                  de prueba gratuita sin tarjeta; genera tu clave en
                  build.nvidia.com/settings y guárdala aquí.
                </p>
              </div>
            </>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 8,
              marginTop: 8,
            }}
          >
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
