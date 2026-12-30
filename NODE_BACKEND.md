# Frontend updates for Node.js + MongoDB backend

## Changes made
1. **API base URL** – `.env` now points to `http://localhost:3000` (Node server).
2. **Removed `/index.php`** – all requests use `http://localhost:3000/?q=route.name`.
3. **Media URLs** – static files are served from `/uploads/...` (no more `/public/uploads`).
4. **Response shape** – list helpers accept both legacy keys (`songs`, `albums`, …) and `data`.
5. **Vite proxy** – `/media` proxies to Node backend in development.

## How to run
```bash
# Terminal 1 – backend
cd music4u-node-backend && npm install && npm start

# Terminal 2 – frontend
cd music4u-frontend && npm install && npm run dev
```

Open http://localhost:5173
