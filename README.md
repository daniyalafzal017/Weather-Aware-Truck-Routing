# RouteShield Dispatch — Weather-Aware Truck Routing

A full-stack **React + Django** web application that helps truck drivers and dispatchers select the safest route based on **weather conditions, load weight, and travel time**.

## Architecture (Feature-Driven Monorepo)

```text
Weather-Aware Truck Routing/
├── backend/
│   ├── config/                 # Django settings, URLs, WSGI (WhiteNoise SPA serving)
│   ├── core/                   # Geo math, haversine, polyline checkpoint sampling, corridor grid
│   └── features/
│       ├── geocoding/          # Photon + Nominatim autocomplete & coordinate resolution
│       ├── routing/            # OSRM 3-route generator (with lateral waypoint fallback)
│       ├── weather/            # Batched Open-Meteo 72h forecast & 0-48h heatmap builder
│       ├── risk_engine/        # Weather thresholds, load-weight escalation & route ranking
│       └── trip_planner/       # /api/trips/analyze/ orchestrator & SPA fallback
├── frontend/
│   └── src/
│       ├── app/                # Responsive dispatch layout
│       ├── components/ui/      # Reusable shadcn/ui primitives (Button, Card, Input, Slider, Tabs, Badge)
│       ├── features/
│       │   ├── trip-form/      # Origin/destination autocomplete, departure time, load weight, 10/25/50 mi interval
│       │   ├── route-map/      # Leaflet map + 60fps Canvas CorridorHeatmapLayer
│       │   ├── forecast-slider/# 0-48h forecast scrubber with Play/Pause & metric selector
│       │   └── route-summary/  # 3-route comparison cards, checkpoint timeline, risk rules
│       ├── lib/                # API client, risk color tokens, formatters
│       └── types/              # Shared TypeScript interfaces
├── render.yaml                 # One-click free-tier Render Blueprint
└── Procfile                    # Railway / Heroku / Render start command
```

## Risk & Recommendation Rules

- **Wind**: `<25 mph` Low, `25–34` Moderate, `35–44` High, `45–54` Severe, `>=55 mph` No Travel
- **Rain**: `<0.10 in/hr` Low, `0.10–0.25` Moderate, `0.25–0.50` High, `0.50–1.00` Severe, `>1.00` No Travel
- **Snow**: `<0.5 in/hr` Low, `0.5–1.0` Moderate, `1.0–2.0` High, `2.0–3.0` Severe, `>3.0` No Travel
- **Load Escalation**:
  - `>=55 mph` → **No Travel** for any load
  - `45–54 mph` + `>30,000 lb` → **No Travel**
  - `35–44 mph` + `>40,000 lb` → **Severe**
- **Route Ranking Priority**: (1) Fewest No-Travel & Severe miles → (2) Fewest High miles → (3) Lowest average risk → (4) Shortest travel time.

## Local Development

### 1. Backend (Django)
```powershell
cd backend
.venv\Scripts\python.exe manage.py runserver 8000
```
Run backend tests:
```powershell
cd backend
.venv\Scripts\pytest -v
```

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://127.0.0.1:8000`.

## Free-Tier Deployment (Render / Railway)

Because Django serves the built `frontend/dist` bundle via **WhiteNoise** (`config/urls.py` + `FrontendAppView`), you can deploy the **entire monorepo as a single free web service**—no paid database or API keys required (uses OSRM, Open-Meteo, and Photon/Nominatim).

1. Push this repository to GitHub.
2. On **Render**, click **New → Blueprint** and select the repo (`render.yaml` is auto-detected) on the **Free** plan.
