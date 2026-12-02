# AI SiteForge - Full-Stack Bundle (`server.js` + Frontend + Vercel Ready)

## Folder Structure
- `server.js`: Express backend server (`/api/generate` BYOK AI proxy, `/api/mcp` JSON-RPC MCP proxy, aur static files server).
- `api/index.js`: Vercel serverless entry point jo `server.js` ko chalata hai.
- `public/index.html`: Poora Frontend UI (Google Login, BYOK API Key Settings, MCP Plugins, Local-First Auto-Draft, Publish, aur Supabase Sync).
- `public/logo.svg`: Website ka built-in main logo & banner graphic.
- `package.json`: Node.js dependencies (`express`).
- `vercel.json`: Vercel routing config (`/api/*` aur `/public/*`).

## Local / VPS / Render par kaise chalayein
```bash
npm install
npm start
```

## Vercel par kaise publish karein
1. Is ZIP ko unzip karein (saari files aur `api/`, `public/` folders ko ek saath rakhein).
2. Vercel par project import/deploy karein — Vercel `package.json`, `vercel.json`, aur `api/index.js` (`server.js`) ko automatically detect kar lega.
3. Supabase dashboard mein `projects` table (`id`, `user_id`, `title`, `html_code`, `status`, `updated_at`) aur **Google Auth** enable karein.
