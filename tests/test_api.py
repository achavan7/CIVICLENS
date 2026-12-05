from pathlib import Path
import sys

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ticket-api"))

from main import app  # noqa: E402


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_tickets.db"
    monkeypatch.setenv("TICKET_DB_PATH", str(db_file))
    with TestClient(app) as test_client:
        yield test_client


def _sample_payload(**overrides):
    data = {
        "category": "pothole",
        "department": "public_works",
        "severity": 4,
        "description": "Large pothole near the crosswalk causing traffic delays.",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "address": "100 MG Road, Bengaluru",
        "issue_id": "ISS-001",
    }
    data.update(overrides)
    return data


def test_health(client: TestClient):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_cors_headers(client: TestClient):
    response = client.get("/health", headers={"Origin": "http://localhost:3000"})
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "*"


def test_create_tickets_increments_id(client: TestClient):
    first = client.post("/tickets", json=_sample_payload())
    assert first.status_code == 201
    first_data = first.json()
    assert first_data["ticket_id"] == "TKT-1001"
    assert first_data["status"] == "open"
    assert first_data["department"] == "public_works"
    assert "created_at" in first_data and first_data["created_at"]

    second = client.post(
        "/tickets",
        json=_sample_payload(
            category="streetlight",
            department="electrical",
            severity=2,
            issue_id="ISS-002",
        ),
    )
    assert second.status_code == 201
    second_data = second.json()
    assert second_data["ticket_id"] == "TKT-1002"
    assert second_data["status"] == "open"
    assert second_data["department"] == "electrical"


def test_list_and_get_tickets(client: TestClient):
    assert client.get("/tickets").json() == []

    client.post("/tickets", json=_sample_payload())
    client.post("/tickets", json=_sample_payload(issue_id="ISS-002"))

    list_resp = client.get("/tickets")
    assert list_resp.status_code == 200
    tickets = list_resp.json()
    assert len(tickets) == 2
    assert [t["ticket_id"] for t in tickets] == ["TKT-1001", "TKT-1002"]

    get_resp = client.get("/tickets/TKT-1001")
    assert get_resp.status_code == 200
    ticket = get_resp.json()
    assert ticket["ticket_id"] == "TKT-1001"
    assert ticket["category"] == "pothole"
    assert ticket["severity"] == 4
    assert ticket["issue_id"] == "ISS-001"


def test_get_ticket_not_found(client: TestClient):
    resp = client.get("/tickets/TKT-9999")
    assert resp.status_code == 404


def test_update_ticket_status(client: TestClient):
    client.post("/tickets", json=_sample_payload())

    patch_resp = client.patch(
        "/tickets/TKT-1001/status",
        json={"status": "in_progress"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "in_progress"

    get_resp = client.get("/tickets/TKT-1001")
    assert get_resp.status_code == 200
    assert get_resp.json()["status"] == "in_progress"


def test_update_ticket_status_not_found(client: TestClient):
    resp = client.patch("/tickets/TKT-9999/status", json={"status": "closed"})
    assert resp.status_code == 404


@pytest.mark.parametrize(
    "bad_overrides",
    [
        {"severity": 0},
        {"severity": 6},
        {"category": "   "},
        {"latitude": 95.0},
        {"longitude": -200.0},
    ],
)
def test_create_ticket_validation_errors(client: TestClient, bad_overrides: dict):
    resp = client.post("/tickets", json=_sample_payload(**bad_overrides))
    assert resp.status_code == 422


def test_update_status_validation_error(client: TestClient):
    client.post("/tickets", json=_sample_payload())
    resp = client.patch("/tickets/TKT-1001/status", json={"status": "   "})
    assert resp.status_code == 422
