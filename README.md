# MONO STUDIO — Frontend

Interfaz web minimalista en blanco y negro (React + TypeScript + Vite) conectada a **Supabase** (Auth + PostgreSQL) y al backend **FastAPI** (YouTube Data API v3, YouTube Suggest, Reddit, Hacker News y Wikipedia).

## Desarrollo local
```bash
npm install
npm run dev
```

## Variables de entorno
Copia `.env.example` a `.env` (o configúralas en Vercel / Cloudflare Pages / Netlify):
- `VITE_API_URL`: URL del backend FastAPI (ej. `https://cubica-ajavace4guhyamff.eastus2-01.azurewebsites.net`)
- `VITE_SUPABASE_URL`: URL de tu proyecto Supabase
- `VITE_SUPABASE_ANON_KEY`: Anon public key de tu proyecto Supabase

## Tabla en Supabase
Ejecuta el contenido de `supabase_schema.sql` en el **SQL Editor** de Supabase para crear la tabla `video_projects` con Row Level Security (RLS).
