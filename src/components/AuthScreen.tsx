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
    <div
      className="app-shell"
      style={{
        minHeight: '100vh',
        justifyContent: 'space-between',
        padding: 24,
      }}
    >
      <div
        style={{
          maxWidth: 1280,
          width: '100%',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div className="brand">
          <div className="brand-mark">M/</div>
          <span>MONO STUDIO</span>
        </div>
        <button
          className="btn btn-icon"
          onClick={onToggleTheme}
          title="Alternar blanco / negro"
          aria-label="Alternar tema"
        >
          {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </button>
      </div>

      <div
        style={{
          width: '100%',
          maxWidth: 420,
          margin: '40px auto',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--bg)',
          padding: 30,
        }}
      >
        <div style={{ marginBottom: 22 }}>
          <span className="badge" style={{ marginBottom: 10 }}>
            SUPABASE AUTH
          </span>
          <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.03em' }}>
            {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          </h1>
          <p style={{ fontSize: 13, color: 'var(--fg-muted)', marginTop: 4 }}>
            Accede a tu estudio minimalista de nichos, tendencias y guiones.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            padding: 3,
            background: 'var(--bg-subtle)',
            marginBottom: 20,
          }}
        >
          <button
            type="button"
            className={`nav-tab ${mode === 'login' ? 'active' : ''}`}
            style={{ justifyContent: 'center', padding: '9px 12px' }}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            Entrar
          </button>
          <button
            type="button"
            className={`nav-tab ${mode === 'register' ? 'active' : ''}`}
            style={{ justifyContent: 'center', padding: '9px 12px' }}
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
              <label
                style={{
                  display: 'block',
                  fontSize: 11,
                  fontWeight: 600,
                  marginBottom: 6,
                }}
              >
                NOMBRE
              </label>
              <input
                type="text"
                className="input"
                placeholder="Tu nombre o canal"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
              />
            </div>
          )}

          <div>
            <label
              style={{
                display: 'block',
                fontSize: 11,
                fontWeight: 600,
                marginBottom: 6,
              }}
            >
              CORREO ELECTRÓNICO
            </label>
            <input
              type="email"
              className="input"
              placeholder="creador@ejemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: 11,
                fontWeight: 600,
                marginBottom: 6,
              }}
            >
              CONTRASEÑA
            </label>
            <input
              type="password"
              className="input"
              placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : '••••••••'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === 'register' ? 6 : 1}
            />
          </div>

          {error && (
            <div
              className="mono"
              style={{
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                padding: '9px 12px',
                fontSize: 12,
              }}
            >
              ✕ {error}
            </div>
          )}

          {info && (
            <div
              className="mono"
              style={{
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                padding: '9px 12px',
                fontSize: 12,
              }}
            >
              ✓ {info}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '10px 14px', marginTop: 4 }}
            disabled={loading}
          >
            {loading
              ? 'Procesando...'
              : mode === 'login'
              ? 'Entrar al Studio'
              : 'Crear cuenta'}
            <ArrowRight size={14} />
          </button>
        </form>
      </div>

      <div
        className="mono"
        style={{
          textAlign: 'center',
          fontSize: 11,
          color: 'var(--fg-muted)',
        }}
      >
        MONO STUDIO // YOUTUBE WORKFLOW ENGINE
      </div>
    </div>
  );
};
