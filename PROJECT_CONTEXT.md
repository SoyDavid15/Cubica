# MONO STUDIO — Contexto del Proyecto y Registro de Cambios

> Este documento sirve como **contexto técnico y bitácora de cambios** para desarrolladores y asistentes de IA que trabajen en este repositorio.

---

## 1. Visión General

**MONO STUDIO** es una aplicación web minimalista en blanco y negro diseñada para asistir en el flujo completo de creación de videos para YouTube:
1. **Explorador de Nichos**: Descubrimiento de categorías con tracción en YouTube (`chart=mostPopular`) cruzado con tendencias en vivo de Wikipedia.
2. **Temas Populares & Outliers**: Búsqueda por nicho que calcula el **Outlier Score** (`vistas / suscriptores`) y **vistas/día** en YouTube, combinado con **YouTube Autocomplete**, **Reddit** y **Hacker News**.
3. **Flujo de Creación (Pipeline)**: Tablero Kanban (`Idea` → `Investigación` → `Guion` → `Grabación / Ed.` → `Publicado`) con estudio lateral (fórmulas de títulos CTR, concepto de miniatura, guion con contador de palabras/duración estimada y checklist de publicación).
4. **Autenticación y Persistencia por Usuario**: Registro/login con JWT y base de datos **PostgreSQL**.

---

## 2. Stack Tecnológico

- **Frontend**: React 19 / TypeScript, Vite, `lucide-react`, CSS puro con variables (`src/index.css`) en estética estrictamente monocromática (tema Claro/Papel y Oscuro/Obsidiana).
- **Backend principal**: Python 3.13 + **FastAPI** (`backend/`), `uvicorn`, `httpx` (asíncrono), `SQLAlchemy` + `psycopg[binary]` (PostgreSQL), `bcrypt` + `PyJWT` (autenticación).
- **Backend legado (alternativo)**: Node.js + Express (`server/`), mantenido inicialmente antes de migrar a FastAPI.
- **Base de datos**: PostgreSQL 16 (local vía `docker-compose.yml` o en la nube vía `DATABASE_URL`).

---

## 3. Estructura de Archivos

```text
├── index.html                        # Punto de entrada HTML (fuentes Inter & JetBrains Mono)
├── package.json                      # Scripts npm ("dev" corre FastAPI + Vite en paralelo)
├── tsconfig.json                     # Configuración TypeScript (src y server)
├── vite.config.ts                    # Proxy /api -> http://localhost:3001
├── docker-compose.yml                # Servicio PostgreSQL 16 local (puerto 5432)
├── .env.example                      # Variables de entorno requeridas/opcionales
├── PROJECT_CONTEXT.md                # Este archivo (contexto + changelog)
│
├── backend/                          # Backend activo en Python (FastAPI)
│   ├── requirements.txt              # Dependencias Python (FastAPI, SQLAlchemy, psycopg, bcrypt, PyJWT, httpx)
│   ├── main.py                       # App FastAPI, CORS, lifespan (create_all) y rutas /api/*
│   ├── database.py                   # Engine SQLAlchemy, normalización de DATABASE_URL y get_db()
│   ├── models.py                     # Modelos ORM: User y VideoProjectDB
│   ├── auth.py                       # Hash bcrypt, creación/validación JWT y get_current_user()
│   └── services/
│       ├── youtube.py                # YouTube Data API v3 + cálculo de Outlier Score + fallback Demo
│       └── external_apis.py          # YouTube Suggest, Reddit JSON, Hacker News Algolia, Wikipedia Pageviews
│
├── src/                              # Frontend React + TypeScript
│   ├── main.tsx                      # Montaje de React
│   ├── vite-env.d.ts                 # Tipos de cliente Vite
│   ├── types.ts                      # Interfaces compartidas (AuthUser, NicheSummary, VideoOutlier, VideoProject, etc.)
│   ├── index.css                     # Sistema de diseño B&W (Light/Dark)
│   ├── App.tsx                       # Estado global, sesión JWT, navegación y sincronización con /api/projects
│   └── components/
│       ├── AuthScreen.tsx            # Login / Registro B&W
│       ├── NicheExplorer.tsx         # Vista de Nichos + Pulso Wikipedia
│       ├── TopicFinder.tsx           # Vista de Outliers + Autocomplete + Reddit + Hacker News
│       ├── WorkflowBoard.tsx         # Tablero Kanban + Studio Drawer de guion/miniatura
│       └── SettingsModal.tsx         # Modal para configurar YouTube API Key, región e idioma
│
└── server/                           # Backend inicial en Node/Express (reemplazado por backend/ FastAPI)
    ├── index.ts
    └── services/
        ├── youtube.ts
        └── externalApis.ts
```

---

## 4. Base de Datos y Endpoints API

### Tablas PostgreSQL (`backend/models.py`)
- **`users`**: `id`, `name`, `email` (unique), `hashed_password`, `created_at`.
- **`video_projects`**: `id` (string PK), `user_id` (FK -> `users.id`, `ON DELETE CASCADE`), `title`, `niche`, `stage`, `source_label`, `source_url`, `hook`, `script_body`, `thumbnail_concept`, `thumbnail_text`, `checklist_json`, `created_at`, `updated_at`.

### Endpoints (`backend/main.py`)
- `GET /api/health` — Estado del servidor FastAPI, conexión a PostgreSQL (`dbConnected`) y APIs activas.
- `POST /api/auth/register` — Registro de usuario; devuelve `{ token, user }`.
- `POST /api/auth/login` — Inicio de sesión; devuelve `{ token, user }`.
- `GET /api/auth/me` — Usuario autenticado actual (requiere `Authorization: Bearer <token>`).
- `GET /api/projects` — Lista proyectos del usuario autenticado.
- `POST /api/projects` — Crea un proyecto en PostgreSQL.
- `PUT /api/projects/{project_id}` — Actualiza proyecto del usuario.
- `DELETE /api/projects/{project_id}` — Elimina proyecto del usuario.
- `GET /api/niches?region=ES&lang=es` — Nichos populares en YouTube (o Demo sin API Key) + Wikipedia Trending.
- `GET /api/topics?q=...&region=ES&lang=es&order=viewCount` — Videos Outliers + YouTube Suggest + Reddit + Hacker News.
- `POST /api/ai-intent` — Responde conversación general o devuelve consultas de investigación; el frontend debe mostrar `response` cuando `mode` sea `conversation` y no iniciar una búsqueda.
- `POST /api/ai-script` — Genera un guion estructurado para YouTube o TikTok con `hook`, secciones, notas visuales y llamada a la acción.
- `POST /api/test-youtube-key` — Verifica validez de una YouTube Data API v3 Key.

*(Nota: Las rutas de YouTube aceptan la clave vía header `x-youtube-api-key` desde el frontend o `YOUTUBE_API_KEY` en `.env`.)*

---

## 5. Variables de Entorno y Ejecución

Variables en `.env` (ver `.env.example`):
- `DATABASE_URL`: Cadena de conexión PostgreSQL (por defecto `postgresql+psycopg://postgres:postgres@localhost:5432/mono_studio`).
- `JWT_SECRET`: Secreto para firmar tokens JWT (`HS256`).
- `JWT_EXPIRE_HOURS`: Duración del token en horas (por defecto `168`).
- `YOUTUBE_API_KEY`: Opcional; también configurable desde la UI en **APIs**.
- `PORT`: Puerto del backend (`3001`).

Comandos clave:
```bash
# 1. Instalar dependencias Python (si se actualizó requirements.txt)
backend\.venv\Scripts\pip.exe install -r backend\requirements.txt

# 2. Levantar PostgreSQL local con Docker (opcional)
docker compose up -d

# 3. Ejecutar Backend FastAPI (3001) + Frontend Vite (5173)
npm run dev

# 4. Compilar frontend para producción
npm run build
```

---

## 6. Registro de Cambios (Changelog)

### [2026-11-30] — Chat conversacional y guiones por plataforma
- **Corregido**: El frontend ya muestra directamente las respuestas `mode: conversation` de `/api/ai-intent`. Antes, una respuesta sin consultas de búsqueda se convertía en una búsqueda literal de YouTube, causando resultados ajenos como «Billie Bust Up».
- **Añadido**: El chat puede solicitar guiones, elegir YouTube o TikTok y abrir un panel con enganche, narración, notas visuales y CTA. El historial reciente se envía para resolver seguimientos.
- **Nota de despliegue**: La generación de guiones requiere que el backend publique `/api/ai-script`.

### [2026-11-30] — Versión 1.7.2: Asistente conversacional y selector de IA
- **Sincronizado**: Versión actual del proyecto raíz, incluyendo el Asistente (`AssistantChat.tsx`), el panel de tendencias (`NicheTrends.tsx`), el contexto de canal, la investigación personalizada y las mejoras visuales y de flujo asociadas.
- **Añadido**: Selector de proveedor y versión del modelo directamente en la cabecera del chat; solo muestra proveedores con clave conectada y reutiliza la elección en la interpretación y el análisis. NVIDIA NIM se incorpora al catálogo y a Ajustes.
- **Actualizado**: Si la interpretación con IA falla, el chat continúa con una búsqueda directa en lugar de detener la investigación.
- **Verificado**: `npm run build` (TypeScript + Vite) sin errores antes de la publicación.

### [2026-11-29] — Versión 1.4.1: Catálogo de modelos de IA actualizado a los más recientes
- **Actualizado**: `src/lib/aiModels.ts` — catálogo con los modelos más recientes (nov 2026): OpenAI serie **GPT-6** (`gpt-6.2-sol` recomendado, `gpt-6.2-astra` máxima calidad, `gpt-6.1-terra`, `gpt-6-luna`), Anthropic **Claude 5.5** (`claude-sonnet-5-5` recomendado, `claude-fable-5-2`, `claude-opus-5-5`, `claude-haiku-5-5`), Google **Gemini 4** (`gemini-4-hydrogen` recomendado, `gemini-4-carbon`, `gemini-4-neon`, `gemini-4-argon`, `gemini-3.8-flash`), DeepSeek **V4** (`deepseek-flash`, `deepseek-v4-pro`) y Groq (`openai/gpt-oss-120b` recomendado, `gpt-oss-20b`, Llama 3.3/3.1).
- **Importante**: Los modelos antiguos ya retirados (`gpt-4o-mini`, `gemini-2.0-flash` apagado por Google, `deepseek-chat` renombrado) desaparecen del selector; `resolveAiModel()` reasigna automáticamente al recomendado del catálogo a quien los tuviera guardados.
- **Verificado**: `npm run build` sin errores.

### [2026-11-29] — Versión 1.4.0: Análisis IA de resultados + Modelos de IA en Ajustes
- **Añadido**: `src/lib/aiModels.ts` — catálogo de versiones de modelo por proveedor (OpenAI, Anthropic, Gemini, DeepSeek, Groq) con `resolveAiModel()`.
- **Actualizado**: `src/types.ts` — `AppSettings.aiModels` (versión de modelo elegida por proveedor), `AiTopic.evidence` (dato real que respalda cada propuesta) y `AiAnalysisApiResponse` (summary, opportunities, gaps, keywords).
- **Actualizado**: `src/components/SettingsModal.tsx` — sección **Ajustes** con pestañas "YouTube" y "Modelos de IA": claves por proveedor (campo enmascarado) + **selector de versión del modelo** por proveedor.
- **Actualizado**: `src/App.tsx` — `fetchAiAnalysis()` envía los **resultados reales** de la búsqueda (outliers de YouTube, Reddit, Hacker News, sugerencias y keywords) a `POST /api/ai-analysis` junto a proveedor, versión de modelo, idioma y región; la respuesta de la IA respeta el **idioma elegido en el buscador**; claves/modelos cargados y persistidos en `user_settings` de Supabase (`ai_keys`, `ai_models`).
- **Actualizado**: `src/components/TopicFinder.tsx` — sección única "ANÁLISIS IA DE LOS RESULTADOS" (eliminadas secciones IA duplicadas): selector de proveedor y versión, badge de idioma, resumen del análisis, oportunidades con `DATO:` de evidencia y keywords clicables, huecos detectados y términos emergentes; botón "Al flujo" por oportunidad.
- **Actualizado**: `supabase_schema.sql` — columnas `ai_keys` y `ai_models` (jsonb) en `user_settings` (con `add column if not exists`).
- **Verificado**: `npm run build` (tsc + vite) sin errores.

### [2026-11-27] — Versión 1.3.0: Configuración de usuario persistente en Supabase
- **Añadido**: Tabla `user_settings` en `supabase_schema.sql` (`user_id` PK -> `auth.users`, `youtube_api_key`, `region_code`, `lang`, `theme`) con políticas RLS propias (select/insert/update/delete con `auth.uid() = user_id`).
- **Actualizado**: `src/App.tsx` — al iniciar sesión carga la configuración de la cuenta desde `user_settings` (si no existe, siembra la fila con la configuración local del navegador); `persistSettings()` guarda en localStorage y hace upsert en Supabase al conectar la YouTube API Key, cambiar región/idioma o alternar el tema. La configuración sobrevive al cierre de la app y sigue al usuario en cualquier dispositivo.

### [2026-11-27] — Versión 1.2.0: Migración de Login y BD a Supabase
- **Eliminado**: Sistema propio de login SQL/JWT (`database.py`, `models.py`, `auth.py`, `docker-compose.yml` y rutas `/api/auth/*` y `/api/projects` del backend FastAPI).
- **Añadido**: `src/lib/supabase.ts` y `supabase_schema.sql` para autenticación (`Supabase Auth`) y persistencia de `video_projects` con Row Level Security (RLS) directamente en Supabase.
- **Actualizado**: `src/components/AuthScreen.tsx`, `src/App.tsx`, `src/types.ts`, `package.json` (`@supabase/supabase-js`) y `.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
- **Actualizado**: `mono-studio-backend` simplificado a servidor stateless de agregación de APIs (YouTube Data v3, Suggest, Reddit, Hacker News, Wikipedia).

### [2026-11-27] — Versión 1.1.1: Refinamiento Visual Minimalista y Bordes Semi-Redondeados
- **Actualizado**: `src/index.css` incorporando tokens `--radius-sm` (`6px`), `--radius-md` (`10px`) y `--radius-lg` (`14px`), mayor aire entre secciones, bordes más suaves (`#eaeaea` / `#222222`), navegación tipo segmento y desenfoque sutil en modales/drawers.
- **Actualizado**: `src/components/AuthScreen.tsx`, `src/components/WorkflowBoard.tsx` y `src/App.tsx` para aplicar bordes semi-redondeados consistentes en tarjetas, alertas, checklists y notificaciones.

### [2026-11-27] — Versión 1.1.0: Autenticación y Persistencia en PostgreSQL
- **Añadido**: `backend/database.py` con SQLAlchemy y normalización automática de `DATABASE_URL` para `psycopg` (PostgreSQL).
- **Añadido**: `backend/models.py` con tablas `users` y `video_projects`.
- **Añadido**: `backend/auth.py` con hashing `bcrypt`, tokens JWT (`PyJWT`) y dependencia `get_current_user`.
- **Añadido**: `docker-compose.yml` con PostgreSQL 16 Alpine para desarrollo local.
- **Actualizado**: `backend/main.py` con `lifespan` para crear tablas, endpoints `/api/auth/*`, CRUD `/api/projects` y verificación `dbConnected` en `/api/health`.
- **Actualizado**: `backend/requirements.txt` incorporando `sqlalchemy`, `psycopg[binary]`, `bcrypt` y `PyJWT`.
- **Añadido**: `src/components/AuthScreen.tsx` con interfaz de login/registro minimalista en blanco y negro.
- **Actualizado**: `src/types.ts` y `src/App.tsx` para manejar sesión JWT en `localStorage` (`mono_yt_token_v1`), cerrar sesión y sincronizar proyectos con PostgreSQL en lugar de solo `localStorage`.

### [2026-11-27] — Versión 1.0.1: Migración de Backend a Python (FastAPI)
- **Añadido**: Carpeta `backend/` con `main.py`, `services/youtube.py`, `services/external_apis.py`, `requirements.txt` y entorno virtual `backend/.venv`.
- **Actualizado**: `package.json` para que `npm run server` y `npm run dev` ejecuten `uvicorn` (`backend/main.py`) en el puerto `3001` (manteniendo `server:node` como respaldo).
- **Verificado**: Endpoints `/api/health`, `/api/niches` y `/api/topics` validados mediante `TestClient` de FastAPI.

### [2026-11-27] — Versión 1.0.0: Creación Inicial de MONO STUDIO
- **Añadido**: Proyecto Vite + React + TypeScript (`package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`).
- **Añadido**: Sistema de diseño monocromático en `src/index.css` con soporte para modo claro y oscuro en B&W.
- **Añadido**: Componentes principales `NicheExplorer.tsx`, `TopicFinder.tsx`, `WorkflowBoard.tsx`, `SettingsModal.tsx` y `App.tsx`.
- **Añadido**: Primer backend agregador en Node/Express (`server/`) con soporte para YouTube Data API v3, YouTube Suggest, Reddit, Hacker News y Wikipedia.

---

## 7. Notas para Futuras IAs / Desarrolladores

1. **Mantener la estética**: Cualquier nuevo componente debe respetar estrictamente la paleta blanco/negro (`var(--bg)`, `var(--fg)`, `var(--border)`, `var(--invert-bg)`), bordes de `1px` y tipografía `Inter` / `JetBrains Mono` sin colores saturados ni sombras difuminadas.
2. **Backend activo**: El backend oficial del proyecto es `backend/` (FastAPI). La carpeta `server/` es legado de la v1.0.0 y no se ejecuta con `npm run dev`.
3. **Actualización de este archivo**: Cada vez que se agreguen endpoints, tablas, variables de entorno o componentes nuevos, actualizar las secciones correspondientes y añadir una entrada en la sección **6. Registro de Cambios**.
