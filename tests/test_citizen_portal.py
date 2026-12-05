"""Unit & integration tests for `/api/riseissue` citizen reporting backend."""

from __future__ import annotations

from pathlib import Path
import sys

from fastapi.testclient import TestClient
import httpx
import pytest


TICKET_API_DIR = Path(__file__).resolve().parents[1] / "ticket-api"
if str(TICKET_API_DIR) not in sys.path:
    sys.path.insert(0, str(TICKET_API_DIR))

import citizen_portal  # noqa: E402
import main  # noqa: E402


VALID_PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n"
    b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
    b"\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0\x00\x00\x03\x01\x01\x00\xc9\xfe\x92\xef"
    b"\x00\x00\x00\x00IEND\xaeB`\x82"
) + b"\x00" * 64


@pytest.fixture()
def portal_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    db_file = tmp_path / "citizen_portal_test.db"
    monkeypatch.setenv("TICKET_DB_PATH", str(db_file))
    monkeypatch.setenv("TELEGRAM_BOT_TOKEN", "999999:TEST_TELEGRAM_SECRET_TOKEN")
    monkeypatch.setenv("TELEGRAM_CHAT_ID", "-1001234567890")
    monkeypatch.setenv("N8N_INTAKE_WEBHOOK_URL", "https://n8n.example.test/webhook/civiclens-web-intake")
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "sb_secret_test_key")
    monkeypatch.setenv("CIVICLENS_SUBMIT_RATE_LIMIT_PER_MIN", "20")
    citizen_portal._rate_limiter.reset()
    main.init_db()
    citizen_portal.init_citizen_tables()
    return TestClient(main.app)


def _base_form() -> dict[str, str]:
    return {
        "full_name": "Ananya Sharma",
        "category": "Road Damage",
        "address": "14th Cross, Indiranagar 2nd Stage",
        "city": "Bengaluru",
        "pin_code": "560038",
        "description": "Deep road cave-in near the bus stop creating a danger for two-wheelers.",
        "privacy_consent": "true",
        "latitude": "12.9784",
        "longitude": "77.6408",
    }


def test_citizen_health_flags(portal_client: TestClient) -> None:
    res = portal_client.get("/api/riseissue/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["telegram_bot_configured"] is True
    assert body["telegram_chat_configured"] is True
    assert body["n8n_intake_configured"] is True
    assert body["supabase_configured"] is True


def test_validation_rejects_phone_honeypot_and_invalid_image(portal_client: TestClient) -> None:
    # 1. Phone number rejection
    bad_phone = _base_form()
    bad_phone["phone_number"] = "9876543210"
    res = portal_client.post(
        "/api/riseissue/submissions",
        data=bad_phone,
        files={"photo": ("issue.png", VALID_PNG_BYTES, "image/png")},
    )
    assert res.status_code == 422

    # 2. Honeypot rejection
    spam_form = _base_form()
    spam_form["website"] = "https://spam.example"
    res = portal_client.post(
        "/api/riseissue/submissions",
        data=spam_form,
        files={"photo": ("issue.png", VALID_PNG_BYTES, "image/png")},
    )
    assert res.status_code == 400

    # 3. Magic-byte inspection blocks disguised executable/text payload
    res = portal_client.post(
        "/api/riseissue/submissions",
        data=_base_form(),
        files={"photo": ("fake.jpg", b"not actually a real jpeg payload" * 10, "image/jpeg")},
    )
    assert res.status_code == 422

    # 4. Oversized file (> 5 MB)
    huge = b"\x89PNG\r\n\x1a\n" + (b"\x00" * (5 * 1024 * 1024 + 50))
    res = portal_client.post(
        "/api/riseissue/submissions",
        data=_base_form(),
        files={"photo": ("huge.png", huge, "image/png")},
    )
    assert res.status_code == 413


def test_submission_telegram_n8n_and_supabase_completion(
    portal_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    supabase_state = {"ready": False}
    seen_calls: list[str] = []

    class MockAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url: str, **kwargs):
            seen_calls.append(f"POST {url}")
            if "api.telegram.org" in url and url.endswith("/sendPhoto"):
                return httpx.Response(200, json={"ok": True, "result": {"message_id": 7711}})
            if "n8n.example.test" in url:
                return httpx.Response(
                    202,
                    json={"ok": True, "executionId": "exec-9921", "status": "Processing"},
                )
            if "/rest/v1/citizen_submissions" in url:
                return httpx.Response(201, json=[])
            return httpx.Response(404)

        async def get(self, url: str, **kwargs):
            seen_calls.append(f"GET {url}")
            if "/rest/v1/civic_reports" in url and supabase_state["ready"]:
                return httpx.Response(
                    200,
                    json=[
                        {
                            "report_id": url.split("report_id=eq.")[1].split("&")[0],
                            "ticket_id": "TKT-WEB-441",
                            "ticket_status": "CREATED",
                            "assigned_department": "Road Maintenance Department",
                            "risk_level": "HIGH",
                        }
                    ],
                )
            return httpx.Response(200, json=[])

    monkeypatch.setattr(citizen_portal.httpx, "AsyncClient", MockAsyncClient)

    res = portal_client.post(
        "/api/riseissue/submissions",
        data=_base_form(),
        files={"photo": ("road.png", VALID_PNG_BYTES, "image/png")},
        headers={"Idempotency-Key": "idem-001"},
    )
    assert res.status_code == 201
    created = res.json()
    ref_id = created["reference_id"]
    assert ref_id.startswith("CIVIC-WEB-")
    assert created["submission_state"] == "Processing"
    assert created["telegram_status"] == "sent"
    assert created["telegram_message_id"] == "7711"
    assert created["n8n_status"] == "dispatched"
    assert created["n8n_execution_id"] == "exec-9921"
    # Citizen full name must NEVER be returned publicly
    assert "Ananya" not in res.text

    # Idempotency replay returns same reference without double dispatch
    replay = portal_client.post(
        "/api/riseissue/submissions",
        data=_base_form(),
        files={"photo": ("road.png", VALID_PNG_BYTES, "image/png")},
        headers={"Idempotency-Key": "idem-001"},
    )
    assert replay.status_code == 201
    assert replay.json()["reference_id"] == ref_id

    # Duplicate content without idempotency key triggers 409 Conflict
    dup = portal_client.post(
        "/api/riseissue/submissions",
        data=_base_form(),
        files={"photo": ("road.png", VALID_PNG_BYTES, "image/png")},
    )
    assert dup.status_code == 409

    # Once n8n finishes and stores in Supabase civic_reports, GET upgrades truthfully to Completed
    supabase_state["ready"] = True
    polled = portal_client.get(f"/api/riseissue/submissions/{ref_id}")
    assert polled.status_code == 200
    done = polled.json()
    assert done["submission_state"] == "Completed"
    assert done["ticket_id"] == "TKT-WEB-441"
    assert done["assigned_department"] == "Road Maintenance Department"
    assert done["can_retry"] is False
    assert "Ananya" not in polled.text


def test_failure_preserves_submission_and_retry_recovers(
    portal_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    downstream_healthy = {"ok": False}

    class RecoveryMockClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url: str, **kwargs):
            if not downstream_healthy["ok"]:
                if "api.telegram.org" in url:
                    return httpx.Response(502, text="Bad Gateway TEST_TELEGRAM_SECRET_TOKEN")
                if "n8n.example.test" in url:
                    raise httpx.ConnectError("n8n temporarily offline")
            else:
                if "api.telegram.org" in url:
                    return httpx.Response(200, json={"ok": True, "result": {"message_id": 8820}})
                if "n8n.example.test" in url:
                    return httpx.Response(200, json={"ok": True, "executionId": "exec-retry-1", "status": "Processing"})
            return httpx.Response(200, json=[])

        async def get(self, url: str, **kwargs):
            return httpx.Response(200, json=[])

    monkeypatch.setattr(citizen_portal.httpx, "AsyncClient", RecoveryMockClient)

    res = portal_client.post(
        "/api/riseissue/submissions",
        data=_base_form(),
        files={"photo": ("drain.png", VALID_PNG_BYTES, "image/png")},
    )
    assert res.status_code == 201
    failed = res.json()
    assert failed["submission_state"] == "Failed"
    assert failed["can_retry"] is True
    assert failed["telegram_status"] == "failed"
    assert "TEST_TELEGRAM_SECRET_TOKEN" not in (failed.get("telegram_error") or "")

    # Recover downstream and retry using saved reference number
    downstream_healthy["ok"] = True
    retried = portal_client.post(f"/api/riseissue/submissions/{failed['reference_id']}/retry")
    assert retried.status_code == 200
    body = retried.json()
    assert body["submission_state"] == "Processing"
    assert body["telegram_status"] == "sent"
    assert body["telegram_message_id"] == "8820"
    assert body["n8n_status"] == "dispatched"
    assert body["retry_count"] == 1


def test_backend_mediated_intake_when_n8n_unconfigured(
    portal_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("N8N_INTAKE_WEBHOOK_URL", "")
    monkeypatch.setenv("TELEGRAM_CHAT_ID", "")
    civic_rows: list[dict] = []

    class DirectMockClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def get(self, url: str, **kwargs):
            return httpx.Response(200, json=civic_rows)

        async def post(self, url: str, **kwargs):
            if "/rest/v1/civic_reports" in url:
                payload = kwargs.get("json") or {}
                civic_rows.append(payload)
                return httpx.Response(201, json=[payload])
            return httpx.Response(201, json=[])

    monkeypatch.setattr(citizen_portal.httpx, "AsyncClient", DirectMockClient)

    res = portal_client.post(
        "/api/riseissue/submissions",
        data=_base_form(),
        files={"photo": ("pothole.png", VALID_PNG_BYTES, "image/png")},
    )
    assert res.status_code == 201
    body = res.json()
    assert body["submission_state"] == "Completed"
    assert body["n8n_status"] == "backend_mediated"
    assert body["supabase_report_id"] == body["reference_id"]
    assert body["ticket_id"] == f"TKT-{body['reference_id']}"
    assert body["can_retry"] is False
    assert len(civic_rows) == 1
    assert civic_rows[0]["citizen_name"] is None

    # Linked ticket is also queryable via Ticket API without 404
    tkt = portal_client.get(f"/tickets/{body['ticket_id']}")
    assert tkt.status_code == 200
    assert tkt.json()["issue_id"] == body["reference_id"]
