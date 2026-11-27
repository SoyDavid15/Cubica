-- Ejecuta este SQL en el SQL Editor de tu proyecto en Supabase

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

alter table public.video_projects enable row level security;

create policy "Users can view their own projects"
  on public.video_projects for select
  using (auth.uid() = user_id);

create policy "Users can insert their own projects"
  on public.video_projects for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own projects"
  on public.video_projects for update
  using (auth.uid() = user_id);

create policy "Users can delete their own projects"
  on public.video_projects for delete
  using (auth.uid() = user_id);
