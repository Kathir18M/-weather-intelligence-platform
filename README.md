# Weather Intelligence Platform

A full-stack Weather Intelligence Platform built for the **PM Accelerator Full Stack AI Engineer Intern** technical assessment.

## 1. Project Introduction

The Weather Intelligence Platform combines real-time meteorological data, air quality monitoring, historical archive analysis, rule-based safety recommendations, interactive mapping, PostgreSQL persistence, and multi-format report exports in a unified web application.

## 2. Problem Statement

Standard weather apps typically show raw temperature and basic icons without contextualizing atmospheric risks (such as combined UV exposure, air quality, wind gusts, and multi-day temperature swings) or allowing users to persist and export location weather snapshots for reporting.

## 3. Solution Overview

- **Live Multi-Source Telemetry**: Integrates Open-Meteo Forecast, Geocoding, Historical Archive, and Air Quality APIs via an asynchronous FastAPI backend.
- **Transparent Rule-Based Intelligence**: Evaluates live measurements against deterministic thresholds to surface severity-ranked advisories (`low`, `moderate`, `high`, `critical`) with exact trigger explanations.
- **Full Persistence & Exports**: Stores weather snapshots in PostgreSQL (`weather_records`) with full CRUD and exports to JSON, CSV, XML, PDF, and Markdown.

## 4. Features

- City, town, landmark, and postal-code search with debounced autocomplete
- Browser GPS geolocation (`Use My Location`) with graceful permission handling
- Current conditions with °C / °F toggle, wind direction, pressure, UV index, cloud cover, and rainfall
- 5-day forecast with sunrise/sunset, precipitation probability, and max UV
- Air Quality Intelligence (US AQI, European AQI, PM2.5, PM10, CO, NO₂, O₃)
- Historical Weather Archive (validated past date ranges, summary stats, and trend charts)
- Interactive Recharts analytics (temperature range, precipitation probability, UV, historical trends)
- Interactive Leaflet + OpenStreetMap map with click-to-query coordinates
- Saved Locations / Search History (PostgreSQL CRUD with pagination & sorting)
- Weather Video Insights via YouTube Data API v3 (when `YOUTUBE_API_KEY` is configured)
- Multi-format exports: JSON, CSV, XML, PDF, Markdown

## 5. Technology Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Recharts, Leaflet
- **Backend**: Python 3.11+, FastAPI, SQLAlchemy 2.x, Alembic, Pydantic Settings, HTTPX, ReportLab
- **Database**: PostgreSQL 16 (Docker Compose for local dev), `psycopg` 3

## 6. System Architecture

```text
Next.js Frontend (App Router, Recharts, Leaflet)
        │  HTTPS / REST (NEXT_PUBLIC_API_BASE_URL)
        ▼
FastAPI Backend (CORS, Rate Limiting, Validation, Services)
   ├── Open-Meteo (Forecast, Geocoding, Archive, Air Quality)
   ├── YouTube Data API v3 (optional)
   └── SQLAlchemy 2.x + Alembic ──► PostgreSQL 16 (weather_records)
```

## 7. Database Schema

Table: `weather_records`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `INTEGER` | Primary key |
| `location_name` | `VARCHAR(200)` | Indexed |
| `country` | `VARCHAR(120)` | Nullable |
| `latitude` | `FLOAT` | Indexed with `longitude` |
| `longitude` | `FLOAT` | Indexed with `latitude` |
| `start_date` | `DATE` | Indexed with `end_date` |
| `end_date` | `DATE` | Validated `start_date <= end_date` |
| `weather_data` | `JSONB` | Snapshot payload |
| `created_at` | `TIMESTAMPTZ` | Server default `now()`, indexed |
| `updated_at` | `TIMESTAMPTZ` | Auto-updated |

## 8. API Endpoint Documentation

- `GET /health` — Service health check
- `GET /api/weather/search?location=Chennai` — Geocoding search (up to 5 results)
- `GET /api/weather/current?latitude=13.0827&longitude=80.2707` — Current weather
- `GET /api/weather/forecast?latitude=13.0827&longitude=80.2707` — 5-day forecast (`timezone=auto`, `forecast_days=5`)
- `GET /api/weather/air-quality?latitude=13.0827&longitude=80.2707` — Live AQI & pollutants
- `GET /api/weather/historical?latitude=13.0827&longitude=80.2707&start_date=YYYY-MM-DD&end_date=YYYY-MM-DD` — Historical archive
- `GET /api/weather/intelligence?latitude=13.0827&longitude=80.2707` — Rule-based advisories
- `GET /api/weather/videos?condition=rain&location=Chennai` — YouTube recommendations
- `POST /api/weather/records` — Create saved weather record
- `GET /api/weather/records` — List saved records (paginated, sorted, filtered)
- `GET /api/weather/records/{id}` — Retrieve single record
- `PUT /api/weather/records/{id}` — Update record
- `DELETE /api/weather/records/{id}` — Delete record
- `GET /api/weather/export/{json|csv|xml|pdf|markdown}` — Download exported report

## 9. External API Integrations

- **Open-Meteo Forecast API** (`https://api.open-meteo.com/v1/forecast`)
- **Open-Meteo Geocoding API** (`https://geocoding-api.open-meteo.com/v1/search`)
- **Open-Meteo Historical Archive API** (`https://archive-api.open-meteo.com/v1/archive`)
- **Open-Meteo Air Quality API** (`https://air-quality-api.open-meteo.com/v1/air-quality`)
- **OpenStreetMap** (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`)
- **YouTube Data API v3** (`https://www.googleapis.com/youtube/v3/search`, optional)

## 10. Screenshots

> _Placeholder: Add screenshots of the Dashboard, 5-Day Forecast, Air Quality, Analytics, Interactive Map, and Saved Locations views after capturing from your running instance._

## 11. Local Installation Instructions

Prerequisites: **Node.js 20+**, **Python 3.11+**, **Docker & Docker Compose**.

## 12. Environment Variable Setup

- Copy `backend/.env.example` to `backend/.env` and configure:
  - `APP_ENV=development`
  - `DATABASE_URL=postgresql+psycopg://weather_user:weather_password@localhost:5432/weather_db`
  - `CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000`
  - `YOUTUBE_API_KEY=` (optional)
  - `RATE_LIMIT_PER_MINUTE=120`
- Copy `frontend/.env.example` to `frontend/.env.local` and set:
  - `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api` (or `http://localhost:8000/api`)

## 13. Docker Setup

```bash
docker compose up -d
```

## 14. Frontend and Backend Startup Commands

**Backend (`backend/`):**

```powershell
.\venv\Scripts\Activate.ps1
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Frontend (`frontend/`):**

```powershell
npm install
npm run dev
```

## 15. Testing Instructions

```powershell
# Backend tests (mocked HTTP + isolated DB)
cd backend
.\venv\Scripts\pytest.exe -v

# Frontend tests, lint, and build
cd frontend
npm test
npm run lint
npm run build
```

## 16. Deployment Instructions

- **Backend & PostgreSQL (Render)**: Use [render.yaml](file:///k:/weather-intelligence-platform/render.yaml). Set `CORS_ORIGINS` to your production Vercel URL and optionally `YOUTUBE_API_KEY`.
- **Frontend (Vercel)**: Import the repository with root directory `frontend`, set `NEXT_PUBLIC_API_BASE_URL` to your deployed Render API URL (`https://<your-service>.onrender.com/api`), and deploy.

## 17. Known Limitations

- Open-Meteo Historical Archive API has a ~2-day lag for recent observations.
- YouTube recommendations require a valid `YOUTUBE_API_KEY` and are subject to Google API quota limits.
- Rate limiting uses an in-memory per-process sliding window (suitable for single-instance deployments).

## 18. Future Improvements

- Redis-backed distributed rate limiting and response caching
- User authentication and multi-user saved watchlists
- Automated severe weather webhook/email alerts

## 19. Candidate Information

- **Name**: Kathiravan Dhivaghar
- **Project**: Weather Intelligence Platform
- **Role**: Full Stack AI Engineer Intern Technical Assessment

## 20. About PM Accelerator

Product Manager Accelerator (`pmaccelerator.io`), founded by Dr. Nancy Li, is a career coaching and training organization that helps professionals build skills and advance into Product Management and AI Product Management roles through programs such as PMA Pro and the AI PM Bootcamp.
