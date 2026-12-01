import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Bot,
  ExternalLink,
  Flame,
  Pencil,
  Plus,
  Settings,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import { AI_MODEL_CATALOG, AI_PROVIDER_LABELS } from '../lib/aiModels';
import {
  AiAnalysisApiResponse,
  AiChatHistoryMessage,
  AiIntentApiResponse,
  AiProvider,
  AssistantContext,
  ChannelContextApiResponse,
  TopicsApiResponse,
  VideoPlatform,
  VideoScriptApiResponse,
} from '../types';

interface ChatAttachment {
  kind: 'outliers' | 'ai-analysis' | 'channel';
  query?: string;
  topics?: TopicsApiResponse;
  analysis?: AiAnalysisApiResponse;
  channel?: ChannelContextApiResponse;
}

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text?: string;
  attachment?: ChatAttachment;
}

interface AssistantChatProps {
  context: AssistantContext | null;
  onSetContext: (ctx: AssistantContext | null) => void;
  aiProvider: AiProvider;
  aiModel: string;
  availableAiProviders: AiProvider[];
  hasAiKey: boolean;
  onAiProviderChange: (provider: AiProvider) => void;
  onAiModelChange: (provider: AiProvider, model: string) => void;
  /** Tema pulsado fuera del chat (panel de tendencias) para investigar aquí. */
  seed?: { q: string; token: number } | null;
  onSearchTopic: (q: string) => Promise<TopicsApiResponse | null>;
  onAnalyzeIntent: (
    message: string,
    history: AiChatHistoryMessage[]
  ) => Promise<AiIntentApiResponse>;
  onGenerateScript: (
    message: string,
    platform: VideoPlatform,
    history: AiChatHistoryMessage[]
  ) => Promise<VideoScriptApiResponse>;
  onAnalyzeResults: (
    q: string,
    results: TopicsApiResponse | null,
    userGoal: string
  ) => Promise<AiAnalysisApiResponse | null>;
  onAnalyzeChannel: (channel: string) => Promise<ChannelContextApiResponse | null>;
  onCreateProject: (payload: {
    title: string;
    niche: string;
    sourceLabel: string;
    sourceUrl?: string;
  }) => void;
  onOpenSettings: () => void;
  onOpenInTopics: (query: string) => void;
}

const CHANNEL_REF_RE =
  /(youtube\.com\/[^\s]+|^@[A-Za-z0-9_.-]{3,}$|^UC[\w-]{22}$)/i;
const SCRIPT_REQUEST_RE =
  /\b(?:haz(?:me|lo)?|hacer|crea(?:r|me)?|escrib(?:e|eme|ir)|redacta(?:me)?|prepara(?:me)?|arma(?:me)?|dame|quiero|necesito|genera(?:r|me)?)\b/i;
const SCRIPT_TERM_RE = /\b(?:guion(?:es)?|scripts?)\b/i;

function isChannelRef(text: string): boolean {
  return CHANNEL_REF_RE.test(text.trim());
}

function isScriptRequest(text: string): boolean {
  const normalized = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return SCRIPT_TERM_RE.test(normalized) && SCRIPT_REQUEST_RE.test(normalized);
}

const TOPIC_PREFIXES = [
  /^(?:vale|ok|hola[,\s]*)*(?:quiero|me gustar[ií]a|dame|b[uú]scame|busca)\s+(?:hacer\s+)?(?:un\s+video|hablar|contenido|temas?)?\s*(?:de|sobre|acerca\s+de|para)\s+(?:hablar\s+de\s+)?(.+)$/i,
  /^(?:hablar|v[ií]deo|video)\s+(?:de|sobre)\s+(.+)$/i,
];

function extractTopic(text: string): string {
  const t = text.trim().replace(/[?¿!.]+$/g, '');
  for (const re of TOPIC_PREFIXES) {
    const m = t.match(re);
    if (m && m[1] && m[1].trim().length > 2) {
      return m[1].trim();
    }
  }
  return t;
}

function formatCompact(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

/** Une y deduplica las fuentes de las consultas propuestas por la IA. */
function mergeTopicResults(
  results: TopicsApiResponse[],
  queries: string[]
): TopicsApiResponse {
  const first = results[0];
  const videos = Array.from(
    new Map(
      results.flatMap((result) => result.youtube.videos).map((video) => [video.id, video])
    ).values()
  )
    .sort((a, b) => b.viewsPerDay - a.viewsPerDay || b.outlierScore - a.outlierScore)
    .slice(0, 30);

  const keywordCounts = new Map<string, { word: string; count: number }>();
  for (const result of results) {
    for (const keyword of result.youtube.topKeywords) {
      const key = keyword.word.toLocaleLowerCase();
      const current = keywordCounts.get(key);
      keywordCounts.set(key, {
        word: current?.word || keyword.word,
        count: (current?.count || 0) + keyword.count,
      });
    }
  }

  const liveResults = results.filter((result) => result.youtube.mode === 'live');
  const errors = results
    .map((result) => result.youtube.error)
    .filter((error): error is string => Boolean(error));

  return {
    query: queries[0] || first.query,
    youtube: {
      mode: liveResults.length > 0 ? 'live' : 'demo',
      query: queries.join(' | ') || first.youtube.query,
      videos,
      topKeywords: Array.from(keywordCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 15),
      ...(liveResults.length === 0 && errors.length > 0 ? { error: errors[0] } : {}),
    },
    suggestions: Array.from(new Set(results.flatMap((result) => result.suggestions))).slice(0, 24),
    reddit: Array.from(
      new Map(results.flatMap((result) => result.reddit).map((topic) => [topic.id, topic])).values()
    )
      .sort((a, b) => b.score - a.score)
      .slice(0, 18),
    hackerNews: Array.from(
      new Map(
        results.flatMap((result) => result.hackerNews).map((topic) => [topic.id, topic])
      ).values()
    )
      .sort((a, b) => b.points - a.points)
      .slice(0, 15),
  };
}

export const AssistantChat: React.FC<AssistantChatProps> = ({
  context,
  onSetContext,
  aiProvider,
  aiModel,
  availableAiProviders,
  hasAiKey,
  onAiProviderChange,
  onAiModelChange,
  seed,
  onSearchTopic,
  onAnalyzeIntent,
  onGenerateScript,
  onAnalyzeResults,
  onAnalyzeChannel,
  onCreateProject,
  onOpenSettings,
  onOpenInTopics,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 1,
      role: 'assistant',
      text: context
        ? context.kind === 'channel'
          ? `Tengo el contexto de tu canal ${context.title}. Puedes preguntarme sobre el canal, pedir ideas o solicitar un guion para YouTube o TikTok.`
          : 'Tengo guardada la descripción de tu contenido. Puedes preguntarme cualquier cosa, pedir ideas o solicitar un guion para YouTube o TikTok.'
        : 'Puedes preguntarme cualquier cosa. Si quieres, también puedo investigar ideas para videos o escribir un guion para YouTube o TikTok.',
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState<
    null | 'intent' | 'topic' | 'analysis' | 'channel' | 'script'
  >(null);
  const [channelDraft, setChannelDraft] = useState('');
  const [aboutDraft, setAboutDraft] = useState('');
  const [scriptPlatform, setScriptPlatform] = useState<VideoPlatform>('youtube');
  const [scriptPanel, setScriptPanel] = useState<VideoScriptApiResponse | null>(null);

  const idRef = useRef(2);
  const scrollRef = useRef<HTMLDivElement>(null);

  const nextId = () => idRef.current++;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, busy]);

  // Un tema pulsado en el panel de tendencias entra al chat como mensaje.
  const seedToken = seed?.token;
  const seedRef = useRef(seed);
  seedRef.current = seed;
  useEffect(() => {
    const current = seedRef.current;
    if (!seedToken || !current?.q) return;
    pushUser(current.q);
    void runTopicResearch(current.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedToken]);

  const pushUser = (text: string) =>
    setMessages((prev) => [...prev, { id: nextId(), role: 'user', text }]);

  const pushAssistant = (text: string, attachment?: ChatAttachment) =>
    setMessages((prev) => [
      ...prev,
      { id: nextId(), role: 'assistant', text, attachment },
    ]);

  const runChannelAnalysis = async (ref: string) => {
    setBusy('channel');
    try {
      const data = await onAnalyzeChannel(ref);
      if (!data) {
        pushAssistant('No pude analizar el canal. Inténtalo de nuevo.');
        return;
      }
      if (data.error) {
        pushAssistant(data.error);
        if (data.error.toLowerCase().includes('key')) {
          pushAssistant('Puedes configurarla ahora mismo:');
        }
        return;
      }
      onSetContext({
        kind: 'channel',
        title: data.title,
        handle: data.handle,
        about: data.about,
        searchSeed: (data.handle || data.title).replace(/^@/, ''),
        channelId: data.channelId,
        subscriberCount: data.subscriberCount,
      });
      pushAssistant(
        `Listo, ya conozco ${data.title}. Tengo su descripción y sus últimos videos como contexto.`,
        { kind: 'channel', channel: data }
      );
      pushAssistant(
        'Ahora dime de qué tema quieres hablar y te busco lo más popular, o pulsa “Sugerir temas” para ideas de tu próximo video.'
      );
    } finally {
      setBusy(null);
    }
  };

  const runTopicResearch = async (userMessage: string, fallbackTopic = userMessage) => {
    const fallback = fallbackTopic.trim();
    if (!fallback) return;

    let queries = [fallback];
    let intentReady = false;

    try {
      if (hasAiKey) {
        setBusy('intent');
        const history: AiChatHistoryMessage[] = messages
          .slice(-12)
          .filter((message) => Boolean(message.text?.trim()))
          .map((message) => ({
            role: message.role,
            content: message.text!.trim(),
          }));
        const intent = await onAnalyzeIntent(userMessage, history);
        if (intent.mode === 'conversation') {
          pushAssistant(
            intent.response?.trim() || 'No pude generar una respuesta. Intenta de nuevo.'
          );
          return;
        }
        if (intent.error || intent.searchQueries.length === 0) {
          pushAssistant(
            intent.error
              ? `IA (${intent.provider || aiProvider}): ${intent.error}`
              : 'No pude preparar una búsqueda útil. Reformula la petición e inténtalo de nuevo.'
          );
          return;
        } else {
          queries = Array.from(
            new Set(intent.searchQueries.map((query) => query.trim()).filter(Boolean))
          ).slice(0, 3);
          intentReady = queries.length > 0;
          pushAssistant(
            `${intent.intentSummary || 'Ya entiendo lo que quieres investigar.'}\n` +
              `Voy a contrastar: ${queries.map((query) => `“${query}”`).join(', ')}.`
          );
        }
      }

      setBusy('topic');
      const searchResults = await Promise.all(
        queries.map((query) => onSearchTopic(query).catch(() => null))
      );
      const successfulResults = searchResults.filter(
        (result): result is TopicsApiResponse => Boolean(result)
      );
      if (successfulResults.length === 0) {
        pushAssistant('No pude completar la búsqueda. Inténtalo de nuevo.');
        return;
      }

      const data = mergeTopicResults(successfulResults, queries);
      const hasResearchData =
        data.youtube.videos.length > 0 ||
        data.suggestions.length > 0 ||
        data.reddit.length > 0 ||
        data.hackerNews.length > 0;

      pushAssistant(
        data.youtube.error
          ? 'YouTube devolvió un problema, así que los videos disponibles son datos de demostración. Las demás fuentes siguen siendo reales.'
          : data.youtube.mode === 'demo'
            ? 'Te muestro videos de demostración porque no hay una clave de YouTube configurada. Las búsquedas sugeridas y comunidades sí aportan datos reales.'
            : hasResearchData
              ? `He reunido ${data.youtube.videos.length} videos únicos y señales de búsqueda y comunidades:`
              : 'No encontré resultados útiles para esas búsquedas. Prueba con un tema más amplio o formula otra petición.',
        { kind: 'outliers', query: data.query || fallback, topics: data }
      );

      if (!hasResearchData) return;

      if (intentReady) {
        setBusy('analysis');
        const analysisQuery = queries.join(' | ');
        const analysis = await onAnalyzeResults(analysisQuery, data, userMessage);
        if (analysis && !analysis.error) {
          pushAssistant(
            `Estas ideas están ordenadas por encaje con ${
              context?.title || 'tu contenido'
            } y potencial de vistas. Cada una incluye el dato real que la respalda.`,
            { kind: 'ai-analysis', query: analysis.query || analysisQuery, analysis }
          );
        } else if (analysis?.error) {
          pushAssistant(`IA (${analysis.provider}): ${analysis.error}`);
        } else {
          pushAssistant('No pude completar la lectura de los resultados con IA.');
        }
      }
    } finally {
      setBusy(null);
    }
  };

  const runSuggestions = async () => {
    if (!context || busy) return;
    const request =
      'Sugiéreme temas para un nuevo video que encajen con mi canal y tengan alto potencial de vistas';
    pushUser(request);
    if (!hasAiKey) {
      pushAssistant(
        'Para analizar tu canal y priorizar ideas con IA necesito que conectes un modelo. Puedes hacerlo en Ajustes → Modelos de IA.'
      );
      onOpenSettings();
      return;
    }
    await runTopicResearch(request, context.searchSeed || context.title);
  };

  const runScriptGeneration = async (userMessage: string) => {
    if (!hasAiKey) {
      pushAssistant(
        'Para escribir un guion, conecta un modelo de IA en Ajustes -> Modelos de IA.'
      );
      onOpenSettings();
      return;
    }

    const history: AiChatHistoryMessage[] = messages
      .slice(-12)
      .filter((message) => Boolean(message.text?.trim()))
      .map((message) => ({
        role: message.role,
        content: message.text!.trim(),
      }));

    setBusy('script');
    try {
      const result = await onGenerateScript(userMessage, scriptPlatform, history);
      if (result.error) {
        pushAssistant(`No pude generar el guion: ${result.error}`);
        return;
      }
      if (!result.ready) {
        pushAssistant(
          result.clarifyingQuestion || 'Sobre que tema quieres que escriba el guion?'
        );
        return;
      }
      setScriptPanel(result);
      pushAssistant(
        `Tu guion para ${result.platform === 'tiktok' ? 'TikTok' : 'YouTube'} esta listo.`
      );
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Error desconocido';
      pushAssistant(`No pude generar el guion: ${detail}`);
    } finally {
      setBusy(null);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput('');
    pushUser(text);

    if (isChannelRef(text)) {
      await runChannelAnalysis(text);
      return;
    }
    if (isScriptRequest(text)) {
      await runScriptGeneration(text);
      return;
    }
    await runTopicResearch(text, extractTopic(text));
  };

  const handleAboutSave = () => {
    const text = aboutDraft.trim();
    if (text.length < 10) return;
    const seed = text.split(/\s+/).slice(0, 6).join(' ');
    onSetContext({
      kind: 'about',
      title: 'Mi contenido',
      about: text,
      searchSeed: seed,
    });
    setAboutDraft('');
    pushAssistant(
      'Guardado. Con esa descripción como contexto, dime un tema para buscarte lo más popular o pide sugerencias para tu próximo video.'
    );
  };

  const busyLabel =
    busy === 'channel'
      ? 'ANALIZANDO TU CANAL…'
      : busy === 'intent'
        ? `INTERPRETANDO TU PETICIÓN CON ${aiProvider.toUpperCase()}…`
        : busy === 'analysis'
          ? `PRIORIZANDO RESULTADOS CON ${aiProvider.toUpperCase()}…`
          : busy === 'script'
            ? `ESCRIBIENDO TU GUION CON ${aiProvider.toUpperCase()}…`
            : 'BUSCANDO EN YOUTUBE Y COMUNIDADES…';

  return (
    <div className="assistant-layout">
      <div className="chat-top">
        <div>
          <div className="kicker" style={{ marginBottom: 6 }}>
            ASISTENTE
          </div>
          <h1 className="section-title" style={{ fontSize: 20 }}>
            Estudio Conversacional
          </h1>
        </div>
        <div className="chat-top-actions">
          {context ? (
            <>
              <span className="badge badge-solid">
                {context.kind === 'channel'
                  ? `CANAL · ${context.title}`
                  : 'DESCRIPCIÓN GUARDADA'}
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onSetContext(null)}
                title="Volver a elegir cómo darme contexto"
              >
                Cambiar
              </button>
            </>
          ) : (
            <span className="badge">SIN CONTEXTO</span>
          )}
          {hasAiKey ? (
            <div className="chat-ai-controls" aria-label="Modelo de IA del asistente">
              <select
                className="select chat-ai-provider"
                value={aiProvider}
                onChange={(e) => onAiProviderChange(e.target.value as AiProvider)}
                disabled={busy !== null}
                aria-label="Proveedor de IA del asistente"
                title="Proveedor de IA"
              >
                {availableAiProviders.map((provider) => (
                  <option key={provider} value={provider}>
                    {AI_PROVIDER_LABELS[provider]}
                  </option>
                ))}
              </select>
              <select
                className="select chat-ai-model"
                value={aiModel}
                onChange={(e) => onAiModelChange(aiProvider, e.target.value)}
                disabled={busy !== null}
                aria-label="Versión del modelo del asistente"
                title="Versión del modelo"
              >
                {(AI_MODEL_CATALOG[aiProvider] || []).map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <button type="button" className="btn btn-sm" onClick={onOpenSettings}>
              <Settings size={13} /> Conectar IA
            </button>
          )}
        </div>
      </div>

      <div className="chat-scroll" ref={scrollRef}>
        {messages.map((msg) => (
          <div key={msg.id} className={`msg-row ${msg.role}`}>
            <div className={`msg ${msg.role}`}>
              {msg.role === 'assistant' && (
                <div className="msg-mark">
                  <Bot size={13} />
                </div>
              )}
              {msg.text && <p>{msg.text}</p>}

              {msg.attachment?.kind === 'channel' && msg.attachment.channel && (
                <div className="msg-attach">
                  <div className="attach-card">
                    <div className="attach-head">
                      <Tv size={14} />
                      <strong>{msg.attachment.channel.title}</strong>
                      {msg.attachment.channel.handle && (
                        <span className="mono attach-dim">
                          {msg.attachment.channel.handle}
                        </span>
                      )}
                    </div>
                    <div className="mono attach-dim" style={{ marginTop: 4 }}>
                      {formatCompact(msg.attachment.channel.subscriberCount ?? 0)} subs ·{' '}
                      {formatCompact(msg.attachment.channel.videoCount ?? 0)} videos
                    </div>
                    {(msg.attachment.channel.recentVideos?.length ?? 0) > 0 && (
                      <div style={{ marginTop: 10 }}>
                        <div className="kicker" style={{ marginBottom: 6 }}>
                          ÚLTIMOS VIDEOS
                        </div>
                        {msg.attachment.channel.recentVideos.slice(0, 5).map((v) => (
                          <div key={v.title} className="attach-line">
                            {v.title}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {msg.attachment?.kind === 'outliers' && msg.attachment.topics && (
                <div className="msg-attach">
                  <div className="attach-card">
                    {msg.attachment.topics.youtube.videos.length === 0 && (
                      <div className="attach-line">
                        No hay videos para mostrar. La IA no inventará métricas ni recomendaciones sin datos.
                      </div>
                    )}
                    {msg.attachment.topics.youtube.videos.slice(0, 5).map((v) => (
                      <div key={v.id} className="attach-row">
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="attach-meta">
                            <span
                              className={`badge ${v.outlierScore >= 3 ? 'badge-solid' : ''}`}
                            >
                              <Flame size={10} /> {v.outlierScore}x
                            </span>
                            <span className="mono attach-dim">
                              {formatCompact(v.views)} vistas ·{' '}
                              {formatCompact(v.viewsPerDay)}/día
                            </span>
                          </div>
                          <div className="attach-title">{v.title}</div>
                          <div className="mono attach-dim">
                            {v.channelTitle} ({formatCompact(v.channelSubscribers)} subs)
                          </div>
                        </div>
                        <button
                          className="btn btn-sm"
                          style={{ flexShrink: 0 }}
                          onClick={() =>
                            onCreateProject({
                              title: v.title,
                              niche: msg.attachment?.query || '',
                              sourceLabel: `YouTube ${v.outlierScore}x`,
                              sourceUrl: v.url,
                            })
                          }
                          title="Guardar en el flujo"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    ))}
                    <div className="attach-actions">
                      <button
                        className="tag-pill"
                        onClick={() => onOpenInTopics(msg.attachment!.query!)}
                      >
                        <ExternalLink size={11} style={{ display: 'inline', marginRight: 5 }} />
                        Ver todos en Temas
                      </button>
                      {!hasAiKey && (
                        <button className="tag-pill" onClick={onOpenSettings}>
                          <Sparkles size={11} style={{ display: 'inline', marginRight: 5 }} />
                          Activar lectura IA
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {msg.attachment?.kind === 'ai-analysis' && msg.attachment.analysis && (
                <div className="msg-attach">
                  <div className="attach-card">
                    {msg.attachment.analysis.summary && (
                      <p style={{ fontSize: 12.5, marginBottom: 10 }}>
                        {msg.attachment.analysis.summary}
                      </p>
                    )}
                    <div className="kicker" style={{ marginBottom: 6 }}>
                      RECOMENDACIONES PRIORIZADAS ({msg.attachment.analysis.opportunities.length})
                    </div>
                    {msg.attachment.analysis.opportunities.slice(0, 6).map((t, i) => (
                      <div key={`${t.title}-${i}`} className="attach-row">
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="attach-meta">
                            <span
                              className={`badge ${t.demand === 'Alta' ? 'badge-solid' : ''}`}
                            >
                              DEMANDA {t.demand.toUpperCase()}
                            </span>
                            {t.channelFit && (
                              <span
                                className={`badge ${t.channelFit === 'Alta' ? 'badge-solid' : ''}`}
                              >
                                ENCAJE {t.channelFit.toUpperCase()}
                              </span>
                            )}
                            <span className="mono attach-dim">#{i + 1}</span>
                          </div>
                          <div className="attach-title">{t.title}</div>
                          <div className="attach-line">{t.angle}</div>
                          {t.why && (
                            <div className="attach-line" style={{ marginTop: 5 }}>
                              {t.why}
                            </div>
                          )}
                          {t.evidence && (
                            <div className="attach-evidence">DATO: {t.evidence}</div>
                          )}
                        </div>
                        <button
                          className="btn btn-sm"
                          style={{ flexShrink: 0 }}
                          onClick={() =>
                            onCreateProject({
                              title: t.title,
                              niche: msg.attachment!.analysis!.query,
                              sourceLabel: `IA · ${msg.attachment!.analysis!.provider}`,
                            })
                          }
                          title="Guardar en el flujo"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    ))}
                    {(msg.attachment.analysis.gaps.length > 0 ||
                      msg.attachment.analysis.keywords.length > 0) && (
                      <div style={{ marginTop: 10 }}>
                        {msg.attachment.analysis.gaps.length > 0 && (
                          <div className="attach-line">
                            <strong>Huecos:</strong>{' '}
                            {msg.attachment.analysis.gaps.join(' · ')}
                          </div>
                        )}
                        {msg.attachment.analysis.keywords.length > 0 && (
                          <div className="attach-line">
                            <strong>Keywords:</strong>{' '}
                            {msg.attachment.analysis.keywords.join(' · ')}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Tarjetas de contexto cuando aún no existe */}
        {!context && (
          <div className="context-cards">
            <div className="option-card">
              <div className="option-head">
                <Tv size={16} /> Analizar mi canal
              </div>
              <p className="option-desc">
                Pega la URL o @handle de tu canal: leo su descripción y últimos
                videos para darte contexto personalizado.
              </p>
              <div className="option-form">
                <input
                  type="text"
                  className="input"
                  placeholder="https://youtube.com/@tucanal"
                  value={channelDraft}
                  onChange={(e) => setChannelDraft(e.target.value)}
                  disabled={busy !== null}
                />
                <button
                  className="btn btn-primary"
                  disabled={!channelDraft.trim() || busy !== null}
                  onClick={() => {
                    const ref = channelDraft.trim();
                    pushUser(ref);
                    setChannelDraft('');
                    void runChannelAnalysis(ref);
                  }}
                >
                  Analizar
                </button>
              </div>
            </div>

            <div className="option-card">
              <div className="option-head">
                <Pencil size={16} /> Describir mi contenido
              </div>
              <p className="option-desc">
                Cuéntale de qué trata tu canal en tus palabras y trabajará a
                partir de eso.
              </p>
              <div className="option-form">
                <textarea
                  className="textarea"
                  style={{ minHeight: 64 }}
                  placeholder="Ej: Hago videos de automatización con IA para emprendedores…"
                  value={aboutDraft}
                  onChange={(e) => setAboutDraft(e.target.value)}
                  disabled={busy !== null}
                />
                <button
                  className="btn btn-primary"
                  disabled={aboutDraft.trim().length < 10 || busy !== null}
                  onClick={handleAboutSave}
                >
                  Guardar
                </button>
              </div>
            </div>
          </div>
        )}

        {busy && (
          <div className="msg-row assistant">
            <div className="msg assistant busy-msg">{busyLabel}</div>
          </div>
        )}
      </div>

      {context && (
        <div className="chat-chips">
          <button className="tag-pill" onClick={() => void runSuggestions()}>
            <Sparkles size={11} style={{ display: 'inline', marginRight: 5 }} />
            Sugerir temas para un nuevo video
          </button>
          {!hasAiKey && (
            <button className="tag-pill" onClick={onOpenSettings}>
              <Settings size={11} style={{ display: 'inline', marginRight: 5 }} />
              Configurar IA
            </button>
          )}
        </div>
      )}

      <form className="chat-composer" onSubmit={handleSend}>
        <select
          className="select script-platform-select"
          value={scriptPlatform}
          onChange={(e) => setScriptPlatform(e.target.value as VideoPlatform)}
          disabled={busy !== null}
          aria-label="Plataforma para el guion"
          title="Formato del guion"
        >
          <option value="youtube">YouTube</option>
          <option value="tiktok">TikTok</option>
        </select>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            context
              ? '¿De qué quieres hablar? Ej: automatización con ia…'
              : 'Describe tu contenido o pega la URL de tu canal…'
          }
          disabled={busy !== null}
          aria-label="Mensaje para el asistente"
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={!input.trim() || busy !== null}
        >
          <ArrowUp size={15} /> Enviar
        </button>
      </form>
      <div className="kicker chat-hint">
        ELIGE YOUTUBE O TIKTOK Y PIDE UN GUION CUANDO LO NECESITES
      </div>

      {scriptPanel && (
        <div
          className="script-panel-backdrop"
          onClick={() => setScriptPanel(null)}
          role="presentation"
        >
          <aside
            className="script-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="script-panel-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="script-panel-header">
              <div>
                <div className="kicker">GUION GENERADO</div>
                <span className="badge badge-solid">
                  {scriptPanel.platform === 'tiktok' ? 'TIKTOK' : 'YOUTUBE'} ·{' '}
                  {Math.ceil(scriptPanel.targetDurationSeconds / 60)} MIN
                </span>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setScriptPanel(null)}
                aria-label="Cerrar panel del guion"
              >
                <X size={15} />
              </button>
            </header>
            <div className="script-panel-content">
              <h2 id="script-panel-title">{scriptPanel.title}</h2>
              <section className="script-hook">
                <div className="kicker">ENGANCHE INICIAL</div>
                <p>{scriptPanel.hook}</p>
              </section>
              {scriptPanel.segments.map((segment, index) => (
                <section className="script-segment" key={`${segment.section}-${index}`}>
                  <h3>{segment.section}</h3>
                  <p>{segment.narration}</p>
                  {segment.visualNotes && (
                    <div className="script-visual-notes">
                      <strong>Visual:</strong> {segment.visualNotes}
                    </div>
                  )}
                </section>
              ))}
              {scriptPanel.callToAction && (
                <section className="script-cta">
                  <div className="kicker">LLAMADA A LA ACCION</div>
                  <p>{scriptPanel.callToAction}</p>
                </section>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
