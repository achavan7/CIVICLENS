# CIVICLENS Agents Specification

This document describes each agent in the CIVICLENS multi-agent pipeline and its JSON input/output contract.

> **Repository grounding note:** Only **`SCOUT`** ([workflows/WF-04-SCOUT.json](../workflows/WF-04-SCOUT.json)) and **`ROUTER`** ([workflows/WF-07-ROUTER.json](../workflows/WF-07-ROUTER.json)) currently have implemented n8n workflow JSON files in `workflows/`. The remaining six agents (`INTAKE`, `ATLAS`, `VISION`, `SENTINEL`, `VERITAS`, `NOVA`) are **planned** workflows whose contracts below are derived from [sql/schema.sql](../sql/schema.sql), `.env.example`, `WF-04-SCOUT.json`, `WF-07-ROUTER.json`, [ticket-api/main.py](../ticket-api/main.py), and [tests/evaluate.py](../tests/evaluate.py).

---

## Summary Matrix

| Agent | Workflow File | Status in Repo | Primary Responsibility |
|---|---|---|---|
| `INTAKE` | `WF-01-INTAKE` | Planned (not in `workflows/`) | Receive Telegram / webhook photo + location, track `pending_submissions` |
| `ATLAS` | `WF-02-ATLAS` | Planned (not in `workflows/`) | Orchestrate sub-agents, persist `issues` row in Supabase, log `workflow_log` |
| `VISION` | `WF-03-VISION` | Planned (not in `workflows/`) | Classify issue photo (`category`, `description`, `vision_confidence`) via Gemini |
| `SCOUT` | [WF-04-SCOUT.json](../workflows/WF-04-SCOUT.json) | **Implemented** | Reverse-geocode `latitude`/`longitude` via Nominatim |
| `SENTINEL` | `WF-05-SENTINEL` | Planned (not in `workflows/`) | Score severity (`1`–`5`) and provide `severity_reason` |
| `VERITAS` | `WF-06-VERITAS` | Planned (not in `workflows/`) | Deduplicate via Supabase RPC `find_similar_issues` |
| `ROUTER` | [WF-07-ROUTER.json](../workflows/WF-07-ROUTER.json) | **Implemented** | Skip duplicates or map category to department and create ticket via `ticket-api` |
| `NOVA` | `WF-08-NOVA` | Planned (not in `workflows/`) | Send formatted confirmation/status update back to citizen |

---

## 1. INTAKE (Planned — not yet in `workflows/`)

Captures incoming citizen submissions (Telegram messages via `TELEGRAM_BOT_TOKEN` or HTTP test multipart intake from [tests/evaluate.py](../tests/evaluate.py)), pairs photos with coordinates using `public.pending_submissions` (`chat_id`, `photo_file_id`), and passes a normalized payload to `ATLAS`.

**Input JSON (contract):**
```json
{
  "chat_id": 90010001,
  "photo_file_id": "AgACAgUAAxkBAA...",
  "image_url": "https://example.com/civiclens/images/report.jpg",
  "latitude": 12.9756,
  "longitude": 77.6066
}
```

**Output JSON (contract):**
```json
{
  "chat_id": 90010001,
  "image_url": "https://example.com/civiclens/images/report.jpg",
  "latitude": 12.9756,
  "longitude": 77.6066
}
```

---

## 2. ATLAS (Planned — not yet in `workflows/`)

Top-level orchestrator that invokes `VISION`, `SCOUT`, `SENTINEL`, `VERITAS`, `ROUTER`, and `NOVA`, writes the consolidated record to `public.issues` in Supabase, and returns the final JSON summary (consumed by [tests/evaluate.py](../tests/evaluate.py) when triggered via `N8N_TEST_WEBHOOK`).

**Input JSON (contract):**
```json
{
  "chat_id": 90010001,
  "image_url": "https://example.com/civiclens/images/report.jpg",
  "latitude": 12.9756,
  "longitude": 77.6066
}
```

**Output JSON (contract aligned with `public.issues` and `tests/evaluate.py`):**
```json
{
  "id": "11111111-1111-4111-8111-111111111101",
  "category": "road_damage",
  "department": "Roads and Infrastructure",
  "severity_score": 4,
  "is_duplicate": false,
  "ticket_id": "TKT-1001",
  "ticket_status": "open",
  "needs_review": false
}
```

---

## 3. VISION (Planned — not yet in `workflows/`)

Uses Gemini (`GEMINI_API_KEY`) to inspect the civic issue image and output a normalized category (`road_damage`, `garbage`, `waterlogging`, `public_assets`, or `other`), short description, and confidence score (`vision_confidence`).

**Input JSON (contract):**
```json
{
  "image_url": "https://example.com/civiclens/images/report.jpg"
}
```

**Output JSON (contract aligned with `sql/schema.sql` & `WF-07-ROUTER.json`):**
```json
{
  "category": "road_damage",
  "description": "Deep waterlogged pothole near the pedestrian crossing.",
  "vision_confidence": 0.94
}
```

---

## 4. SCOUT (Implemented — [workflows/WF-04-SCOUT.json](../workflows/WF-04-SCOUT.json))

Sub-workflow triggered via `Execute Workflow Trigger` (`inputSource: "passthrough"`). Sends a `GET` request to `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat={{$json.latitude}}&lon={{$json.longitude}}` with header `User-Agent: civiclens-student-project`, then formats the response in a JavaScript `Code` node (`Format Location Output`).

**Input JSON:**
```json
{
  "latitude": 12.9756,
  "longitude": 77.6066
}
```

**Output JSON (exact keys returned by `Format Location Output`):**
```json
{
  "latitude": 12.9756,
  "longitude": 77.6066,
  "address": "MG Road, Bengaluru, Karnataka, India",
  "location_type": "road"
}
```

- `latitude` / `longitude`: Parsed as `Number(...)` from Nominatim's `lat`/`lon`, falling back to the trigger item's `latitude`/`longitude`.
- `address`: Uses `display_name`, falling back to `road`, `suburb`/`neighbourhood`, `city`/`town`/`state`, or `"Unknown location"`.
- `location_type`: Uses `addresstype || type || category || "unknown"`.

---

## 5. SENTINEL (Planned — not yet in `workflows/`)

Evaluates issue urgency and assigns `severity_score` (`1`–`5`, matching the `CHECK (severity BETWEEN 1 AND 5)` constraint in `ticket-api` and `severity_score` in `public.issues`) along with `severity_reason` and `needs_review`.

**Input JSON (contract):**
```json
{
  "category": "road_damage",
  "description": "Deep waterlogged pothole near the pedestrian crossing.",
  "vision_confidence": 0.94,
  "address": "MG Road near Trinity Metro Station, Bengaluru 560001",
  "location_type": "road"
}
```

**Output JSON (contract aligned with `sql/schema.sql`):**
```json
{
  "severity_score": 4,
  "severity_reason": "High traffic arterial road with hazard to two-wheelers.",
  "needs_review": false
}
```

---

## 6. VERITAS (Planned — not yet in `workflows/`)

Calls the Supabase RPC function `find_similar_issues(p_category, p_lat, p_lng, p_radius_m)` defined in [sql/schema.sql](../sql/schema.sql) (default radius `75` meters, 7-day window) to detect nearby non-duplicate issues of the same category.

**Input JSON (contract):**
```json
{
  "category": "road_damage",
  "latitude": 12.9758,
  "longitude": 77.6068
}
```

**Output JSON (contract aligned with `sql/schema.sql` & `WF-07-ROUTER.json`):**
```json
{
  "is_duplicate": true,
  "duplicate_of": "11111111-1111-4111-8111-111111111101",
  "ticket_id": "TKT-1001"
}
```

---

## 7. ROUTER (Implemented — [workflows/WF-07-ROUTER.json](../workflows/WF-07-ROUTER.json))

Sub-workflow triggered via `Execute Workflow Trigger` (`inputSource: "passthrough"`). Evaluates `IF Is Duplicate`:
- When `is_duplicate === true`: skips ticket creation and returns `ticket_status: "skipped_duplicate"`.
- When `is_duplicate !== true`: maps `category` via `Switch Category` to a department `Set` node, calls `POST http://ticket-api:8000/tickets`, and returns `{ department, ticket_id, ticket_status }`.

**Category-to-Department Mapping (`Switch Category`):**

| `category` | Mapped `department` |
|---|---|
| `road_damage` | `Roads and Infrastructure` |
| `garbage` | `Solid Waste Management` |
| `waterlogging` | `Drainage and Water Works` |
| `public_assets` | `Electrical and Public Works` |
| `other` (or extra fallback) | `General Review` |

**Input JSON:**
```json
{
  "is_duplicate": false,
  "category": "road_damage",
  "severity": 4,
  "description": "Deep waterlogged pothole near the pedestrian crossing.",
  "latitude": 12.9756,
  "longitude": 77.6066,
  "address": "MG Road near Trinity Metro Station, Bengaluru 560001",
  "issue_id": "11111111-1111-4111-8111-111111111101"
}
```
*(Note: `Create Ticket API` also accepts `severity_score` as a fallback for `severity` and `id` as a fallback for `issue_id`.)*

**Output JSON (ticket created):**
```json
{
  "department": "Roads and Infrastructure",
  "ticket_id": "TKT-1001",
  "ticket_status": "open"
}
```

**Output JSON (duplicate skipped):**
```json
{
  "department": null,
  "ticket_id": "TKT-1001",
  "ticket_status": "skipped_duplicate"
}
```

---

## 8. NOVA (Planned — not yet in `workflows/`)

Formats and sends the final citizen notification (e.g., via Telegram using `TELEGRAM_BOT_TOKEN`) summarizing the assigned `department`, `ticket_id`, `ticket_status`, and `address`.

**Input JSON (contract):**
```json
{
  "chat_id": 90010001,
  "category": "road_damage",
  "department": "Roads and Infrastructure",
  "ticket_id": "TKT-1001",
  "ticket_status": "open",
  "address": "MG Road near Trinity Metro Station, Bengaluru 560001",
  "is_duplicate": false
}
```

**Output JSON (contract):**
```json
{
  "chat_id": 90010001,
  "notified": true,
  "message_text": "Ticket TKT-1001 (open) routed to Roads and Infrastructure."
}
```
