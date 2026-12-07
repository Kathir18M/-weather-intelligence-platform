# Weather Intelligence Platform

A production-oriented Weather Intelligence Platform built with a Next.js App Router frontend, a FastAPI backend, and PostgreSQL.

## Architecture

- **Frontend (`frontend/`)**: Next.js (App Router), TypeScript, Tailwind CSS
- **Backend (`backend/`)**: Python 3.11+, FastAPI, SQLAlchemy 2.x, Pydantic Settings, `psycopg` 3
- **Database**: PostgreSQL 16 (managed locally via Docker Compose)

### Repository Structure

```text
weather-intelligence-platform/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   │   └── config.py
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── tests/
│   │   └── test_health.py
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   ├── .env.example
│   └── package.json
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Prerequisites

- **Node.js** (v20+ recommended) and **npm**
- **Python** 3.11+
- **Docker** and **Docker Compose**

## Environment Configuration

1. **Backend**: Copy `backend/.env.example` to `backend/.env` and adjust values as needed for your environment:
   - `APP_ENV`: Runtime environment (e.g., `development`, `production`)
   - `DATABASE_URL`: PostgreSQL connection string using `psycopg` 3 (e.g., `postgresql+psycopg://weather_user:weather_password@localhost:5432/weather_db`)
   - `CORS_ORIGINS`: Comma-separated list or JSON array of allowed frontend origins (e.g., `http://localhost:3000`)

2. **Frontend**: Copy `frontend/.env.example` to `frontend/.env.local`:
   - `NEXT_PUBLIC_API_BASE_URL`: Base URL for backend API requests (default: `http://localhost:8000/api`)

> **Note:** Never commit `.env` or `.env.local` files containing real credentials. Only `.env.example` files are tracked in Git.

## Getting Started

### 1. Start PostgreSQL (Docker Compose)

From the repository root:

```bash
docker compose up -d
```

This starts a PostgreSQL 16 container on port `5432` with database `weather_db`, a persistent `postgres_data` volume, and a `pg_isready` healthcheck.

### 2. Start the Backend (FastAPI)

From `backend/`:

**Windows (PowerShell):**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

**macOS / Linux:**

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Verify the backend is running:

- Health check: `GET http://localhost:8000/health`
- Interactive API docs: `http://localhost:8000/docs`

Run backend tests from `backend/`:

```bash
pytest
```

### 3. Start the Frontend (Next.js)

From `frontend/`:

```bash
npm install
cp .env.example .env.local   # or Copy-Item .env.example .env.local on Windows
npm run dev
```

The frontend will be available at `http://localhost:3000`.
