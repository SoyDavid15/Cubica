-- ============================================================
-- MONO STUDIO — Esquema para Supabase
-- Ejecuta este SQL en el SQL Editor de tu proyecto en Supabase.
--
-- NOTA: NO se necesita SQL de login/usuarios. La autenticación
-- la gestiona Supabase Auth (auth.users) y el frontend usa el
-- cliente @supabase/supabase-js. Aquí solo vive la tabla de datos.
-- ============================================================

-- Tabla de proyectos de video del usuario
create table if not exists public.video_projects (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  niche text not null default 'General',
  stage text not null default 'idea',
  source_label text not null default 'Manual',
  source_url text,
  hook text not null default '',
  script_body text not null default '',
  thumbnail_concept text not null default '',
  thumbnail_text text not null default '',
  checklist jsonb not null default '{"hookValidated":false,"thumbnailReady":false,"chaptersAdded":false,"tagsOptimized":false}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índice para listar proyectos por usuario rápidamente
create index if not exists video_projects_user_id_idx
  on public.video_projects (user_id, updated_at desc);

-- Tabla de configuración por usuario (YouTube API Key, claves de IA, modelos de IA, región, idioma, tema)
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  youtube_api_key text not null default '',
  ai_keys jsonb not null default '{}'::jsonb,
  ai_models jsonb not null default '{}'::jsonb,
  region_code text not null default 'ES',
  lang text not null default 'es',
  theme text not null default 'light',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Por si la tabla ya existía de una versión anterior de este schema
alter table public.user_settings
  add column if not exists ai_keys jsonb not null default '{}'::jsonb;
alter table public.user_settings
  add column if not exists ai_models jsonb not null default '{}'::jsonb;

-- Seguridad a nivel de fila: cada usuario solo ve/edita sus proyectos
alter table public.video_projects enable row level security;

drop policy if exists "Users can view their own projects"
  on public.video_projects;
create policy "Users can view their own projects"
  on public.video_projects for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own projects"
  on public.video_projects;
create policy "Users can insert their own projects"
  on public.video_projects for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own projects"
  on public.video_projects;
create policy "Users can update their own projects"
  on public.video_projects for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own projects"
  on public.video_projects;
create policy "Users can delete their own projects"
  on public.video_projects for delete
  using (auth.uid() = user_id);

-- Seguridad a nivel de fila para la configuración del usuario
alter table public.user_settings enable row level security;

drop policy if exists "Users can view their own settings"
  on public.user_settings;
create policy "Users can view their own settings"
  on public.user_settings for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own settings"
  on public.user_settings;
create policy "Users can insert their own settings"
  on public.user_settings for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own settings"
  on public.user_settings;
create policy "Users can update their own settings"
  on public.user_settings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own settings"
  on public.user_settings;
create policy "Users can delete their own settings"
  on public.user_settings for delete
  using (auth.uid() = user_id);
