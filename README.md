# CIVICLENS

AI-Powered City Intelligence & Autonomous Civic Issue Management System orchestrated by **n8n**.

## Overview

CIVICLENS is a multi-agent civic issue reporting platform that connects citizen reports to automated triage, geocoding, severity scoring, spatial deduplication, municipal department routing, ticket persistence, and live operational visualization.

Currently implemented in this repository:
- **Containerized Stack** ([docker-compose.yml](docker-compose.yml)): `n8n` (`5678`), `ticket-api` (`8000`), and `dashboard` (`8080`).
- **Ticket API** ([ticket-api/main.py](ticket-api/main.py)): FastAPI + Pydantic v2 + SQLite microservice with CORS allow-all and `POST /tickets`, `GET /tickets`, `GET /tickets/{ticket_id}`, `PATCH /tickets/{ticket_id}/status`, and `GET /health`.
- **Operations Dashboard** ([dashboard/index.html](dashboard/index.html)): Single-page dark-theme UI (plain HTML/CSS/vanilla JS) polling `http://localhost:8000/tickets` every 10 seconds with KPI cards, category filter, ticket table, and a Leaflet `1.9.4` map.
- **PostgreSQL / Supabase Schema** ([sql/schema.sql](sql/schema.sql), [sql/seed.sql](sql/seed.sql)): `issues` and `pending_submissions` tables, `(category, created_at desc)` index, `find_similar_issues` Haversine deduplication function, and 10 Bengaluru sample rows.
- **n8n Sub-Workflows** ([workflows/WF-04-SCOUT.json](workflows/WF-04-SCOUT.json), [workflows/WF-07-ROUTER.json](workflows/WF-07-ROUTER.json)): Importable JSON workflows for Nominatim reverse geocoding (`SCOUT`) and duplicate check + category routing + ticket creation (`ROUTER`).
- **Tests & Evaluation** ([tests/test_api.py](tests/test_api.py), [tests/evaluate.py](tests/evaluate.py), [tests/labels.csv](tests/labels.csv)): FastAPI `TestClient` suite and an end-to-end webhook evaluation script.

## Architecture

```mermaid
flowchart LR
    TG["Telegram Bot (Citizen Input)"] --> INTAKE["INTAKE (Planned)"]
    INTAKE --> ATLAS["ATLAS (Orchestrator - Planned)"]

    ATLAS --> VISION["VISION (Planned)"]
    ATLAS --> SCOUT["SCOUT (WF-04-SCOUT.json)"]
    ATLAS --> SENTINEL["SENTINEL (Planned)"]
    ATLAS --> VERITAS["VERITAS (Planned)"]
    ATLAS --> ROUTER["ROUTER (WF-07-ROUTER.json)"]
    ATLAS --> NOVA["NOVA (Planned)"]

    INTAKE -.-> SUPA[("Supabase (sql/schema.sql)")]
    VERITAS -.->|"find_similar_issues"| SUPA
    ATLAS -.-> SUPA

    ROUTER -->|"POST /tickets"| TAPI["ticket-api (FastAPI + SQLite :8000)"]
    DASH["dashboard (nginx:alpine :8080)"] -->|"GET /tickets (10s)"| TAPI
    NOVA -.-> TG
```

For component internals, see [docs/architecture.md](docs/architecture.md). For JSON input/output contracts of every agent, see [docs/agents.md](docs/agents.md).

## Setup (Clean Machine)

### Prerequisites
- Git
- Docker and Docker Compose (`docker compose`)
- Python `3.12+` (or `uv`) for running local tests and [tests/evaluate.py](tests/evaluate.py)
- A Supabase project (optional until Supabase-backed workflows are imported)

### Steps
1. Clone the repository and enter the project directory:
   ```bash
   git clone <your-repo-url>
   cd CIVICLENS
   ```
2. Create `.env` from the template and populate your values (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
3. *(Optional, for Supabase)* Run [sql/schema.sql](sql/schema.sql) in the Supabase SQL Editor, followed by [sql/seed.sql](sql/seed.sql) if you want the 10 sample Bengaluru issues.
4. Build and start the stack:
   ```bash
   docker compose up -d --build
   ```
5. Verify the services:
   - **n8n UI**: `http://localhost:5678`
   - **Ticket API Health**: `curl -s http://localhost:8000/health` → `{"status":"ok"}`
   - **Operations Dashboard**: `http://localhost:8080`

## Environment Variables

Defined in [.env.example](.env.example) (loaded into `n8n` via `docker-compose.yml`), plus optional runtime overrides used by `ticket-api` and `tests/evaluate.py`:

| Variable | Used By | Required | Description |
|---|---|---|---|
| `WEBHOOK_URL` | `n8n` | Yes (for webhooks) | Public/base URL n8n uses to register webhook callbacks |
| `GENERIC_TIMEZONE` | `n8n` | Recommended | Timezone for n8n schedules and timestamps (e.g., `Asia/Kolkata`) |
| `TELEGRAM_BOT_TOKEN` | `n8n` (planned `INTAKE`/`NOVA`) | For Telegram | Bot token from BotFather |
| `GEMINI_API_KEY` | `n8n` (planned `VISION`/`SENTINEL`) | For Gemini | Google Gemini API key |
| `SUPABASE_URL` | `n8n` (planned `INTAKE`/`ATLAS`/`VERITAS`) | For Supabase | Supabase project URL |
| `SUPABASE_SERVICE_KEY` | `n8n` (planned `INTAKE`/`ATLAS`/`VERITAS`) | For Supabase | Supabase service role key (keep secret) |
| `N8N_ENCRYPTION_KEY` | `n8n` | Recommended | Stable encryption key for n8n credentials stored in `n8n_data` |
| `TICKET_DB_PATH` | `ticket-api` | No | Overrides SQLite path (defaults to `ticket-api/data/tickets.db` / `/app/data/tickets.db`) |
| `N8N_TEST_WEBHOOK` | `tests/evaluate.py` | Only for `evaluate.py` | Full URL of the n8n intake webhook to benchmark |

## Importing the n8n Workflows

Currently two workflow JSON files exist in `workflows/`:
- [workflows/WF-04-SCOUT.json](workflows/WF-04-SCOUT.json)
- [workflows/WF-07-ROUTER.json](workflows/WF-07-ROUTER.json)

### Via n8n Web UI
1. Open `http://localhost:5678`.
2. Create a new workflow → open the **⋯** menu → **Import from File...**.
3. Import `workflows/WF-04-SCOUT.json` and `workflows/WF-07-ROUTER.json`.

### Via n8n CLI inside Docker
```bash
docker compose exec n8n n8n import:workflow --input=/path/inside/container/WF-04-SCOUT.json
```
*(Or copy/mount `./workflows` when importing.)*

### Post-Import Manual Checklist
- **Re-attach credentials**: Imported n8n JSON files strip credential secrets. Re-attach credentials on any nodes/workflows you connect (Telegram, Gemini, Supabase, or HTTP auth if added).
- **`WF-04-SCOUT`**: Uses `Execute Workflow Trigger` in `passthrough` mode and sends `User-Agent: civiclens-student-project` to Nominatim. Adjust if you want strict field declarations or retry/rate-limit handling.
- **`WF-07-ROUTER`**: Targets `http://ticket-api:8000/tickets` on the Compose network. Verify upstream callers pass `is_duplicate`, `category`, `severity` (or `severity_score`), `description`, `latitude`, `longitude`, `address`, and `issue_id` (or `id`).
- **Parent workflows**: Link any parent `Execute Workflow` nodes to the newly imported workflow IDs in your n8n instance.

## Testing

### 1. Ticket API Unit & Integration Tests ([tests/test_api.py](tests/test_api.py))
Runs `13` pytest cases using FastAPI `TestClient` against an isolated temporary SQLite database:

```bash
uv run --no-project --python 3.13 \
  --with fastapi==0.115.6 \
  --with pydantic==2.10.4 \
  --with httpx==0.28.1 \
  --with pytest==8.3.4 \
  pytest -v tests/test_api.py
```

*(Or run `pytest -v tests/test_api.py` in any Python environment with `ticket-api/requirements.txt` installed.)*

### 2. Pipeline Evaluation Harness ([tests/evaluate.py](tests/evaluate.py))
Reads [tests/labels.csv](tests/labels.csv) (`5` sample Bengaluru rows) and images from `tests/images/`, sends multipart requests (`image`, `lat`, `lng`) to `N8N_TEST_WEBHOOK`, prints accuracy/duplicate/latency metrics, and saves `tests/results.csv` and `tests/confusion.png`.

```bash
export N8N_TEST_WEBHOOK="http://localhost:5678/webhook-test/civiclens-intake"
uv run --no-project --with httpx==0.28.1 --with matplotlib python tests/evaluate.py
```

## Known Limitations

- **Incomplete workflow suite**: Only `WF-04-SCOUT.json` and `WF-07-ROUTER.json` exist in `workflows/`; `INTAKE`, `ATLAS`, `VISION`, `SENTINEL`, `VERITAS`, and `NOVA` are not yet implemented as n8n JSON files in this repo.
- **Non-persistent SQLite container storage**: `ticket-api` writes `/app/data/tickets.db` inside the container with no Docker volume configured in `docker-compose.yml`.
- **Unauthenticated local APIs**: `ticket-api` uses `CORS` allow-all (`*`) without authentication, and `dashboard/app.js` connects directly to `http://localhost:8000/tickets`.
- **Empty `tests/images/`**: Sample image binaries are not checked in; you must supply the 5 image files listed in `tests/labels.csv` (or update the CSV) before running `tests/evaluate.py`.
- **Manual SQL setup**: `sql/schema.sql` and `sql/seed.sql` must be executed manually in Supabase/PostgreSQL.
- **External network requirements**: `WF-04-SCOUT` calls public Nominatim (`nominatim.openstreetmap.org`), and the dashboard loads Leaflet `1.9.4` and CARTO/OpenStreetMap map tiles from CDNs.

## 3-Minute Demo Script

1. **0:00 – 0:45 | Boot & Health Check**
   - Run `docker compose up -d --build`.
   - Confirm API health (`curl -s http://localhost:8000/health`) and open the dark-mode dashboard at `http://localhost:8080` (demonstrating the clean empty state) and n8n at `http://localhost:5678` (showing imported `WF-04-SCOUT` and `WF-07-ROUTER`).
2. **0:45 – 1:45 | Create & Update Tickets via `ticket-api`**
   - Create two Bengaluru tickets with `curl`:
     ```bash
     curl -s -X POST http://localhost:8000/tickets \
       -H "Content-Type: application/json" \
       -d '{"category":"road_damage","department":"Roads and Infrastructure","severity":5,"description":"Deep pothole at Trinity Metro","latitude":12.9756,"longitude":77.6066,"address":"MG Road, Bengaluru","issue_id":"ISS-001"}'

     curl -s -X POST http://localhost:8000/tickets \
       -H "Content-Type: application/json" \
       -d '{"category":"garbage","department":"Solid Waste Management","severity":3,"description":"Overflowing bin near 80ft Road","latitude":12.9352,"longitude":77.6245,"address":"Koramangala 4th Block, Bengaluru","issue_id":"ISS-002"}'
     ```
   - Transition `TKT-1001` status:
     ```bash
     curl -s -X PATCH http://localhost:8000/tickets/TKT-1001/status \
       -H "Content-Type: application/json" \
       -d '{"status":"in_progress"}'
     ```
3. **1:45 – 2:30 | Live Dashboard & Map Walkthrough**
   - Return to `http://localhost:8080` (auto-refreshes every 10s, or click **Refresh Now**).
   - Point out **Total Tickets (`2`)**, **High Severity (4–5) (`1`)**, **Tickets per Department** chips, severity badges, and the Leaflet markers colored by severity.
   - Filter by `Road Damage` using the **Category** dropdown and click the `TKT-1001` row to pan the map and open its popup.
4. **2:30 – 3:00 | n8n Sub-Workflows, SQL Deduplication & Tests**
   - Briefly show `WF-04-SCOUT` (Nominatim reverse geocode) and `WF-07-ROUTER` (duplicate gate + department switch) in n8n, `find_similar_issues` in [sql/schema.sql](sql/schema.sql), and run `pytest -v tests/test_api.py` (`13 passed`).
