import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  FileText,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { VideoProject, WorkflowStage } from '../types';

interface WorkflowBoardProps {
  projects: VideoProject[];
  onAddProject: (title: string, niche: string) => void;
  onUpdateProject: (updated: VideoProject) => void;
  onDeleteProject: (id: string) => void;
}

const STAGES: Array<{ id: WorkflowStage; label: string }> = [
  { id: 'idea', label: 'Idea' },
  { id: 'research', label: 'Investigación' },
  { id: 'script', label: 'Guion' },
  { id: 'production', label: 'Grabación / Ed.' },
  { id: 'published', label: 'Publicado' },
];

const TITLE_FORMULAS = [
  'Probé [Tema] durante 30 días (Resultado Real)',
  'El error #1 al empezar con [Tema]',
  'Cómo dominar [Tema] desde cero en 2026',
  'Por qué nadie te cuenta esto sobre [Tema]',
  '7 claves minimalistas para [Tema]',
];

export const WorkflowBoard: React.FC<WorkflowBoardProps> = ({
  projects,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newNiche, setNewNiche] = useState('');

  const selectedProject = projects.find((p) => p.id === selectedId) ?? null;

  // Cierra el estudio con Escape, como un modal nativo.
  useEffect(() => {
    if (!selectedProject) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedProject]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddProject(newTitle.trim(), newNiche.trim() || 'General');
    setNewTitle('');
    setNewNiche('');
  };

  const countWords = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  };

  const estimateMinutes = (words: number) => {
    if (words === 0) return '0:00';
    const totalSeconds = Math.round((words / 145) * 60);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <div className="kicker" style={{ marginBottom: 8 }}>
            PRODUCCIÓN
          </div>
          <h1 className="section-title">Flujo de Creación</h1>
          <p className="section-subtitle">
            Pipeline desde la idea viral hasta la publicación final.
          </p>
        </div>

        <form
          onSubmit={handleQuickAdd}
          style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
        >
          <input
            type="text"
            className="input"
            style={{ width: 240 }}
            placeholder="Título o idea de video…"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            aria-label="Título del nuevo video"
          />
          <input
            type="text"
            className="input"
            style={{ width: 140 }}
            placeholder="Nicho…"
            value={newNiche}
            onChange={(e) => setNewNiche(e.target.value)}
            aria-label="Nicho del nuevo video"
          />
          <button type="submit" className="btn btn-primary">
            <Plus size={14} /> Nuevo Video
          </button>
        </form>
      </div>

      <div className="pipeline-grid">
        {STAGES.map((stage) => {
          const items = projects.filter((p) => p.stage === stage.id);
          return (
            <div key={stage.id} className="pipeline-col">
              <div className="pipeline-col-header">
                <span>{stage.label}</span>
                <span className="mono">{items.length}</span>
              </div>
              <div className="pipeline-col-body">
                {items.length === 0 ? (
                  <div
                    style={{
                      padding: 14,
                      fontSize: 12,
                      color: 'var(--fg-subtle)',
                      textAlign: 'center',
                      border: '1px dashed var(--border)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    Sin proyectos
                  </div>
                ) : (
                  items.map((proj) => {
                    const words = countWords(`${proj.hook} ${proj.scriptBody}`);
                    return (
                      <div
                        key={proj.id}
                        className="project-card"
                        onClick={() => setSelectedId(proj.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedId(proj.id);
                          }
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 6,
                            gap: 8,
                          }}
                        >
                          <span className="badge">{proj.niche}</span>
                          <span
                            className="mono"
                            style={{ fontSize: 10, color: 'var(--fg-muted)' }}
                          >
                            {words > 0 ? `${words} pal.` : proj.sourceLabel}
                          </span>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.35 }}>
                          {proj.title}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selectedProject && (
        <div className="drawer-backdrop" onClick={() => setSelectedId(null)}>
          <div
            className="drawer"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Estudio de producción"
          >
            <div className="card-header" style={{ marginBottom: 18 }}>
              <div>
                <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-solid">{selectedProject.niche}</span>
                  <span className="badge">{selectedProject.sourceLabel}</span>
                </div>
                <div className="kicker" style={{ marginBottom: 4 }}>
                  ESTUDIO DE PRODUCCIÓN
                </div>
                <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>
                  {selectedProject.title}
                </h2>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {selectedProject.sourceUrl && (
                  <a
                    href={selectedProject.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-icon"
                    title="Ver fuente original"
                  >
                    <ExternalLink size={15} />
                  </a>
                )}
                <button
                  className="btn btn-icon btn-danger"
                  onClick={() => {
                    onDeleteProject(selectedProject.id);
                    setSelectedId(null);
                  }}
                  title="Eliminar proyecto"
                >
                  <Trash2 size={15} />
                </button>
                <button
                  className="btn btn-icon"
                  onClick={() => setSelectedId(null)}
                  title="Cerrar (Esc)"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Etapa & Nicho */}
              <div className="grid-2">
                <div>
                  <label className="field-label" htmlFor="wf-stage">
                    Etapa del flujo
                  </label>
                  <select
                    id="wf-stage"
                    className="select"
                    value={selectedProject.stage}
                    onChange={(e) =>
                      onUpdateProject({
                        ...selectedProject,
                        stage: e.target.value as WorkflowStage,
                      })
                    }
                  >
                    {STAGES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="field-label" htmlFor="wf-niche">
                    Nicho
                  </label>
                  <input
                    id="wf-niche"
                    type="text"
                    className="input"
                    value={selectedProject.niche}
                    onChange={(e) =>
                      onUpdateProject({
                        ...selectedProject,
                        niche: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              {/* Título */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 6,
                    gap: 10,
                  }}
                >
                  <label className="field-label" htmlFor="wf-title" style={{ marginBottom: 0 }}>
                    Título del video
                  </label>
                  <span
                    className="mono"
                    style={{
                      fontSize: 11,
                      color:
                        selectedProject.title.length > 60
                          ? '#b42318'
                          : 'var(--fg-muted)',
                    }}
                  >
                    {selectedProject.title.length}/60 (óptimo CTR)
                  </span>
                </div>
                <input
                  id="wf-title"
                  type="text"
                  className="input"
                  value={selectedProject.title}
                  onChange={(e) =>
                    onUpdateProject({
                      ...selectedProject,
                      title: e.target.value,
                    })
                  }
                />
                <div className="tag-list" style={{ marginTop: 8 }}>
                  {TITLE_FORMULAS.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      className="tag-pill"
                      onClick={() =>
                        onUpdateProject({
                          ...selectedProject,
                          title: tpl.replace('[Tema]', selectedProject.niche),
                        })
                      }
                    >
                      {tpl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Miniatura */}
              <div className="card card-inset">
                <div className="kicker" style={{ marginBottom: 10 }}>
                  CONCEPTO DE MINIATURA (ALTO CONTRASTE)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <input
                    type="text"
                    className="input"
                    placeholder="Texto en miniatura (máx. 3 palabras, ej: 'NO HAGAS ESTO')"
                    value={selectedProject.thumbnailText}
                    onChange={(e) =>
                      onUpdateProject({
                        ...selectedProject,
                        thumbnailText: e.target.value,
                      })
                    }
                    aria-label="Texto de la miniatura"
                  />
                  <textarea
                    className="textarea"
                    style={{ minHeight: 70 }}
                    placeholder="Composición visual: sujeto, expresión, fondo limpio, contraste…"
                    value={selectedProject.thumbnailConcept}
                    onChange={(e) =>
                      onUpdateProject({
                        ...selectedProject,
                        thumbnailConcept: e.target.value,
                      })
                    }
                    aria-label="Concepto visual de la miniatura"
                  />
                </div>
              </div>

              {/* Guion */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 6,
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <label
                    className="field-label"
                    htmlFor="wf-hook"
                    style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: 5 }}
                  >
                    <FileText size={12} /> Gancho (0-30s) & Guion
                  </label>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--fg-muted)' }}>
                    {countWords(
                      `${selectedProject.hook} ${selectedProject.scriptBody}`
                    )}{' '}
                    palabras · ~
                    {estimateMinutes(
                      countWords(
                        `${selectedProject.hook} ${selectedProject.scriptBody}`
                      )
                    )}{' '}
                    min
                  </span>
                </div>
                <textarea
                  id="wf-hook"
                  className="textarea"
                  style={{ minHeight: 75, marginBottom: 10 }}
                  placeholder="Gancho inicial (0-30s): promesa clara y apertura de curiosidad…"
                  value={selectedProject.hook}
                  onChange={(e) =>
                    onUpdateProject({ ...selectedProject, hook: e.target.value })
                  }
                />
                <textarea
                  className="textarea"
                  style={{ minHeight: 160 }}
                  placeholder={'Estructura del guion:\n1. Contexto / Problema\n2. Punto clave 1\n3. Punto clave 2\n4. Clímax / Prueba\n5. Cierre & CTA'}
                  value={selectedProject.scriptBody}
                  onChange={(e) =>
                    onUpdateProject({
                      ...selectedProject,
                      scriptBody: e.target.value,
                    })
                  }
                  aria-label="Cuerpo del guion"
                />
              </div>

              {/* Checklist */}
              <div>
                <div
                  className="kicker"
                  style={{
                    marginBottom: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <CheckSquare size={12} /> CHECKLIST DE PUBLICACIÓN
                </div>
                <div className="grid-2">
                  {[
                    { key: 'hookValidated', label: 'Gancho < 30s validado' },
                    { key: 'thumbnailReady', label: 'Miniatura lista y legible' },
                    { key: 'chaptersAdded', label: 'Capítulos y descripción' },
                    { key: 'tagsOptimized', label: 'Tags y pantalla final' },
                  ].map((item) => {
                    const checked =
                      selectedProject.checklist[
                        item.key as keyof VideoProject['checklist']
                      ];
                    return (
                      <label
                        key={item.key}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '9px 11px',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-md)',
                          cursor: 'pointer',
                          fontSize: 12,
                          background: checked ? 'var(--bg-subtle)' : 'var(--bg)',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            onUpdateProject({
                              ...selectedProject,
                              checklist: {
                                ...selectedProject.checklist,
                                [item.key]: e.target.checked,
                              },
                            })
                          }
                        />
                        {item.label}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
