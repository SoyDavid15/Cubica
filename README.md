# MONO STUDIO — Frontend

Interfaz web minimalista en blanco y negro (React + TypeScript + Vite) para el flujo de creación de videos en YouTube.

## Desarrollo local
```bash
npm install
npm run dev
```
Por defecto, Vite redirige `/api/*` hacia `http://localhost:3001` (el backend FastAPI).

## Despliegue en producción (Vercel / Cloudflare Pages / Netlify)
Configura la variable de entorno:
- `VITE_API_URL=https://tu-backend-fastapi.com`
- Build command: `npm run build`
- Output directory: `dist`
