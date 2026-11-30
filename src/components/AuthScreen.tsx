import React, { useState } from 'react';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { ThemeMode } from '../types';

interface AuthScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  theme,
  onToggleTheme,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!supabase || !isSupabaseConfigured) {
      setError(
        'Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en las variables de entorno.'
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
        }
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim() || email.split('@')[0] },
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
        } else if (!data.session) {
          setInfo(
            'Cuenta creada. Revisa tu correo para confirmar el registro antes de entrar.'
          );
          setMode('login');
        }
      }
    } catch {
      setError('No se pudo conectar con Supabase.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <header className="auth-topbar">
        <div className="brand">
          <div className="brand-mark">M/</div>
          <span>MONO STUDIO</span>
        </div>
        <button
          className="btn btn-icon"
          onClick={onToggleTheme}
          title="Alternar claro / oscuro"
          aria-label="Alternar tema"
        >
          {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </button>
      </header>

      <main className="auth-main">
        {/* Panel de marca */}
        <section className="auth-brand-pane" aria-hidden="true">
          <div>
            <div className="kicker" style={{ marginBottom: 18 }}>
              YOUTUBE CREATOR WORKFLOW
            </div>
            <h1 className="auth-display">
              Del hallazgo
              <br />
              al estreno.
            </h1>
            <p className="auth-lede">
              Nichos con tracción real, outliers validados en múltiples fuentes
              y un pipeline de producción que lleva cada idea hasta su
              publicación.
            </p>
            <div className="auth-specs">
              <div className="auth-spec-row">
                <span className="kicker">01</span>
                <span>Nichos con pulso en vivo</span>
              </div>
              <div className="auth-spec-row">
                <span className="kicker">02</span>
                <span>Outlier Score vistas/suscriptores</span>
              </div>
              <div className="auth-spec-row">
                <span className="kicker">03</span>
                <span>Autocomplete · Reddit · Hacker News</span>
              </div>
              <div className="auth-spec-row">
                <span className="kicker">04</span>
                <span>Pipeline Idea → Publicado</span>
              </div>
            </div>
          </div>
        </section>

        {/* Panel de formulario */}
        <section className="auth-form-pane">
          <div className="auth-card rise-in">
            <div style={{ marginBottom: 20 }}>
              <div className="kicker" style={{ marginBottom: 8 }}>
                {mode === 'login' ? 'ACCESO' : 'REGISTRO'}
              </div>
              <h2 className="auth-title">
                {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
              </h2>
              <p className="auth-subtitle">
                Accede a tu estudio de nichos, tendencias y guiones.
              </p>
            </div>

            <div className="auth-mode-switch" role="tablist" aria-label="Modo de acceso">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`nav-tab ${mode === 'login' ? 'active' : ''}`}
                style={{ justifyContent: 'center', padding: '8px 12px' }}
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
              >
                Entrar
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                className={`nav-tab ${mode === 'register' ? 'active' : ''}`}
                style={{ justifyContent: 'center', padding: '8px 12px' }}
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
              >
                Registrarse
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              {mode === 'register' && (
                <div>
                  <label className="field-label" htmlFor="auth-name">
                    Nombre
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    className="input"
                    placeholder="Tu nombre o canal"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                    autoComplete="name"
                  />
                </div>
              )}

              <div>
                <label className="field-label" htmlFor="auth-email">
                  Correo electrónico
                </label>
                <input
                  id="auth-email"
                  type="email"
                  className="input"
                  placeholder="creador@ejemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="field-label" htmlFor="auth-password">
                  Contraseña
                </label>
                <input
                  id="auth-password"
                  type="password"
                  className="input"
                  placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : '••••••••'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={mode === 'register' ? 6 : 1}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                />
              </div>

              {error && (
                <div className="auth-alert auth-alert-error" role="alert">
                  {error}
                </div>
              )}

              {info && (
                <div className="auth-alert auth-alert-info" role="status">
                  {info}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ marginTop: 4, padding: '10px 16px' }}
              >
                {loading
                  ? 'Procesando…'
                  : mode === 'login'
                    ? 'Entrar al estudio'
                    : 'Crear cuenta'}
                {!loading && <ArrowRight size={14} />}
              </button>

              <p className="auth-legal">
                Autenticación gestionada por Supabase Auth. Tus proyectos se
                guardan en la nube con Row Level Security.
              </p>
            </form>
          </div>
        </section>
      </main>

      <footer className="auth-footer">
        <span className="kicker">
          MONO STUDIO — NICHO · OUTLIER · PIPELINE
        </span>
      </footer>
    </div>
  );
};
