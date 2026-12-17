# Deploying PlayGrid EG (permanent public HTTPS URL, 24/7)

The app is a **single-origin** service: FastAPI serves `/api/*` **and** the compiled React UI from one HTTPS domain, so there is no CORS setup and nothing to run locally.
On first boot it creates the schema, adds any missing columns, and seeds demo data idempotently (`admin@playgrid.eg`, `player@playgrid.eg`, products, orders, vault devices, certificates).

## Option A — Render.com (recommended, ~3 minutes)

1. Push the repo to GitHub (only after you've approved it).
2. Render Dashboard → **New → Blueprint** → select the repo. Render reads [`render.yaml`](render.yaml) and creates:
   - a Docker web service `playgrid-eg` (builds the Vite frontend, then runs FastAPI), and
   - a free Postgres database `playgrid-db`, wired in as `DATABASE_URL`.
3. Click **Apply**. After the build (~4–6 min first time) you get `https://playgrid-eg.onrender.com`.
4. Open it on any phone → **Login → 1-Tap Demo Customer / Demo Super Admin**.

> **Free-tier caveats:** a free web service sleeps after ~15 min idle (first request takes ~30–60 s to wake), and free Postgres expires after a limited period. For a defense day, either upgrade the web service to the cheapest paid plan (always on) or ping `/api/health` every 10 min with a free monitor (UptimeRobot / cron-job.org).

## Option B — Railway

1. New Project → **Deploy from GitHub repo** (it picks up [`railway.json`](railway.json) + `Dockerfile`).
2. Add the **PostgreSQL** plugin; Railway injects `DATABASE_URL` automatically.
3. Service → Variables: set `JWT_SECRET_KEY` to a long random string. Settings → Networking → **Generate Domain**.

## Option C — Vercel frontend + Render/Railway backend

Edit the backend host in [`vercel.json`](vercel.json), then import the repo in Vercel. `/api/*` is proxied to the backend and everything else is served as the SPA. (Option A/B is simpler — prefer them.)

## Option D — Any Docker host

```bash
docker build -t playgrid-eg .
docker run -d -p 8000:8000 -v playgrid-data:/data \
  -e JWT_SECRET_KEY=change-me-long-random \
  playgrid-eg
```
The SQLite file lives on the `/data` volume. Set `DATABASE_URL=postgresql://user:pass@host/db` to use Postgres instead.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | local SQLite file | `postgres://` / `postgresql://` URLs are normalized automatically |
| `JWT_SECRET_KEY` | dev key | **Set a unique secret in production** |
| `DEMO_MODE` | `true` | Enables 1-click demo login. Set `false` for real customers |
| `AUTO_SEED` | `true` | Idempotent demo seeding on startup |
| `SERVE_FRONTEND` | `true` | Serve `frontend/dist` from FastAPI |
| `CORS_ORIGINS` | localhost | Comma-separated extra origins (not needed for single-origin) |
| `BCRYPT_ROUNDS` | `12` | Password hashing cost |

## Run the production build locally (no Docker)

```powershell
cd frontend; npm ci; npm run build
cd ..\backend; python -m venv venv; .\venv\Scripts\pip install -r requirements.txt
.\venv\Scripts\uvicorn app.main:app --host 0.0.0.0 --port 8000
# open http://localhost:8000  (phones on the same Wi-Fi: http://<your-PC-IP>:8000)
```

## Health check

`GET /api/health` → `{"status":"healthy","database_dialect":"postgresql","single_origin_ui":true,...}`
