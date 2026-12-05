# CIVICLENS Architecture

This document describes the architecture of **CIVICLENS** based strictly on the components and specifications present in this repository.

## Implementation Status

| Component | Repository Path | Status |
|---|---|---|
| Docker Compose stack | [docker-compose.yml](../docker-compose.yml) | Implemented (`n8n`, `ticket-api`, `dashboard`) |
| Ticket API (FastAPI + SQLite) | [ticket-api/main.py](../ticket-api/main.py) | Implemented |
| Operations Dashboard (HTML/CSS/JS + Leaflet) | [dashboard/index.html](../dashboard/index.html) | Implemented |
| PostgreSQL / Supabase schema & seed | [sql/schema.sql](../sql/schema.sql), [sql/seed.sql](../sql/seed.sql) | Implemented (SQL scripts; run manually in Supabase) |
| Agent sub-workflow: `SCOUT` | [workflows/WF-04-SCOUT.json](../workflows/WF-04-SCOUT.json) | Implemented |
| Agent sub-workflow: `ROUTER` | [workflows/WF-07-ROUTER.json](../workflows/WF-07-ROUTER.json) | Implemented |
| Agent workflows: `INTAKE`, `ATLAS`, `VISION`, `SENTINEL`, `VERITAS`, `NOVA` | — | Not yet implemented in `workflows/` |
| API & Evaluation tests | [tests/test_api.py](../tests/test_api.py), [tests/evaluate.py](../tests/evaluate.py) | Implemented (`tests/images/` currently empty) |

## End-to-End Architecture Diagram

```mermaid
flowchart LR
    TG["Telegram Bot (Citizen Photos and Location)"] --> INTAKE["WF-01 INTAKE (Planned)"]
    INTAKE --> ATLAS["WF-02 ATLAS (Orchestrator - Planned)"]

    subgraph AGENTS["Multi-Agent Processing (n8n)"]
        direction TB
        ATLAS --> VISION["WF-03 VISION (Gemini Vision - Planned)"]
        ATLAS --> SCOUT["WF-04 SCOUT (Implemented: Nominatim Reverse Geocode)"]
        ATLAS --> SENTINEL["WF-05 SENTINEL (Severity Scoring - Planned)"]
        ATLAS --> VERITAS["WF-06 VERITAS (Haversine Dedup - Planned)"]
        ATLAS --> ROUTER["WF-07 ROUTER (Implemented: Dept Switch and Ticket POST)"]
        ATLAS --> NOVA["WF-08 NOVA (Citizen Reply - Planned)"]
    end

    VISION --> ATLAS
    SCOUT --> ATLAS
    SENTINEL --> ATLAS
    VERITAS --> ATLAS
    ROUTER --> ATLAS

    INTAKE -.->|"pending_submissions"| SUPA[("Supabase / PostgreSQL (sql/schema.sql)")]
    VERITAS -.->|"RPC: find_similar_issues"| SUPA
    ATLAS -.->|"issues table"| SUPA

    ROUTER -->|"POST /tickets"| TAPI["ticket-api (FastAPI + SQLite :8000)"]
    DASH["dashboard (nginx:alpine :8080 + Leaflet)"] -->|"GET /tickets (10s poll)"| TAPI
    NOVA -.->|"Status / Ticket Reply"| TG
```

## Runtime Services ([docker-compose.yml](../docker-compose.yml))

1. **`n8n`** (`docker.n8n.io/n8nio/n8n:latest`, port `5678`)
   - Orchestrates workflows and sub-workflows.
   - Loads environment variables from `.env` and sets `N8N_SECURE_COOKIE=false` for local HTTP access.
   - Persists workflows, credentials, and execution state in the named Docker volume `n8n_data` mounted at `/home/node/.n8n`.

2. **`ticket-api`** (built from [ticket-api/Dockerfile](../ticket-api/Dockerfile), port `8000`)
   - Python `3.12-slim` container running `uvicorn main:app --host 0.0.0.0 --port 8000`.
   - Uses Pydantic v2 models for validation and FastAPI `CORSMiddleware` with `allow_origins=["*"]`.
   - Persists tickets in SQLite inside the container (`TICKET_DB_PATH`, defaulting to `/app/data/tickets.db`), issuing incrementing IDs starting at `TKT-1001`.
   - Exposes:
     - `GET /health`
     - `POST /tickets`
     - `GET /tickets`
     - `GET /tickets/{ticket_id}`
     - `PATCH /tickets/{ticket_id}/status`

3. **`dashboard`** (`nginx:alpine`, port `8080` mapped to container port `80`)
   - Serves static files from `./dashboard` read-only (`/usr/share/nginx/html:ro`).
   - Vanilla JS ([dashboard/app.js](../dashboard/app.js)) polls `http://localhost:8000/tickets` every `10000` ms, renders summary KPI cards (total tickets, severity 4–5 count, per-department counts), a category-filtered table, and a Leaflet `1.9.4` map centered on Bengaluru (`[12.9716, 77.5946]`).

## Database Schema ([sql/schema.sql](../sql/schema.sql))

- **`public.issues`**: Stores citizen report metadata (`chat_id`, `image_url`), vision triage (`category`, `description`, `vision_confidence`), geocoded location (`latitude`, `longitude`, `address`), severity (`severity_score`, `severity_reason`), deduplication (`is_duplicate`, `duplicate_of`), routing (`department`, `ticket_id`, `status`, `needs_review`), and execution audit trail (`workflow_log` JSONB).
- **`public.pending_submissions`**: Buffers `chat_id` and `photo_file_id` while awaiting location follow-up.
- **`idx_issues_category_created_at`**: Composite B-tree index on `(category, created_at desc)` to speed up category-filtered time-window queries.
- **`public.find_similar_issues(p_category, p_lat, p_lng, p_radius_m default 75)`**: SQL function returning up to `5` non-duplicate `issues` of the same category created in the last `7 days` within `p_radius_m` meters using the Haversine formula (`R = 6371000.0`), ordered newest first.
- **[sql/seed.sql](../sql/seed.sql)**: Seeds `10` sample Bengaluru issues (including one `needs_review` row and one `is_duplicate` row).

## Known Architectural Limitations

- **Partial workflow coverage**: Only `WF-04-SCOUT.json` and `WF-07-ROUTER.json` exist in `workflows/`; the `INTAKE`, `ATLAS`, `VISION`, `SENTINEL`, `VERITAS`, and `NOVA` workflows are not yet committed.
- **Ephemeral SQLite storage in `ticket-api`**: `docker-compose.yml` does not attach a named volume to `ticket-api`, so removing or recreating the `ticket-api` container resets `/app/data/tickets.db`.
- **No authentication or network isolation**: `ticket-api` enables `allow_origins=["*"]` with unauthenticated CRUD endpoints, and `dashboard/app.js` calls `http://localhost:8000/tickets` directly from the browser.
- **Manual Supabase provisioning**: `sql/schema.sql` and `sql/seed.sql` are standalone SQL files and are not applied automatically by `docker-compose.yml`.
- **External dependencies**: `WF-04-SCOUT` relies on public Nominatim (`nominatim.openstreetmap.org`, subject to 1 req/sec rate limits), and `dashboard` loads Leaflet `1.9.4` and CARTO/OSM map tiles from external CDNs.
