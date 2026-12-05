from contextlib import asynccontextmanager
from datetime import datetime, timezone
import os
from pathlib import Path
import sqlite3
from typing import List

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

from ai_engine import init_ai_tables, router as ai_router
from citizen_portal import citizen_router, init_citizen_tables


DEFAULT_DB_PATH = Path(__file__).resolve().parent / "data" / "tickets.db"


def get_db_path() -> Path:
    """Return the configured SQLite database file path."""
    return Path(os.getenv("TICKET_DB_PATH", str(DEFAULT_DB_PATH)))


def get_connection() -> sqlite3.Connection:
    """Open a SQLite connection with row dictionary access."""
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create the tickets table if it does not already exist."""
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS tickets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticket_id TEXT UNIQUE,
                category TEXT NOT NULL,
                department TEXT NOT NULL,
                severity INTEGER NOT NULL CHECK (severity BETWEEN 1 AND 5),
                description TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                address TEXT NOT NULL,
                issue_id TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'open',
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


class TicketCreate(BaseModel):
    category: str = Field(..., min_length=1)
    department: str = Field(..., min_length=1)
    severity: int = Field(..., ge=1, le=5)
    description: str = Field(..., min_length=1)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    address: str = Field(..., min_length=1)
    issue_id: str = Field(..., min_length=1)

    @field_validator("category", "department", "description", "address", "issue_id")
    @classmethod
    def strip_non_empty(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Field must not be blank")
        return stripped


class TicketCreateResponse(BaseModel):
    ticket_id: str
    status: str
    department: str
    created_at: str


class TicketResponse(BaseModel):
    ticket_id: str
    category: str
    department: str
    severity: int
    description: str
    latitude: float
    longitude: float
    address: str
    issue_id: str
    status: str
    created_at: str


class TicketStatusUpdate(BaseModel):
    status: str = Field(..., min_length=1)

    @field_validator("status")
    @classmethod
    def strip_status(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Status must not be blank")
        return stripped


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    init_ai_tables()
    init_citizen_tables()
    yield


app = FastAPI(title="CIVICLENS Ticket API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(ai_router)
app.include_router(citizen_router)


def _row_to_ticket(row: sqlite3.Row) -> TicketResponse:
    return TicketResponse(
        ticket_id=row["ticket_id"],
        category=row["category"],
        department=row["department"],
        severity=row["severity"],
        description=row["description"],
        latitude=row["latitude"],
        longitude=row["longitude"],
        address=row["address"],
        issue_id=row["issue_id"],
        status=row["status"],
        created_at=row["created_at"],
    )


@app.get("/health")
def health_check() -> dict[str, str]:
    """Return service health and verify database connectivity."""
    init_db()
    with get_connection() as conn:
        conn.execute("SELECT 1")
    return {"status": "ok"}


@app.post(
    "/tickets",
    response_model=TicketCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_ticket(payload: TicketCreate) -> TicketCreateResponse:
    """Create a new civic issue ticket with an incrementing TKT-XXXX ID."""
    init_db()
    created_at = datetime.now(timezone.utc).isoformat()
    initial_status = "open"

    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO tickets (
                category, department, severity, description,
                latitude, longitude, address, issue_id, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.category,
                payload.department,
                payload.severity,
                payload.description,
                payload.latitude,
                payload.longitude,
                payload.address,
                payload.issue_id,
                initial_status,
                created_at,
            ),
        )
        row_id = cursor.lastrowid
        ticket_id = f"TKT-{1000 + row_id}"
        conn.execute(
            "UPDATE tickets SET ticket_id = ? WHERE id = ?",
            (ticket_id, row_id),
        )
        conn.commit()

    return TicketCreateResponse(
        ticket_id=ticket_id,
        status=initial_status,
        department=payload.department,
        created_at=created_at,
    )


@app.get("/tickets", response_model=List[TicketResponse])
def list_tickets() -> List[TicketResponse]:
    """List all tickets ordered by creation sequence."""
    init_db()
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM tickets ORDER BY id ASC").fetchall()
    return [_row_to_ticket(row) for row in rows]


@app.get("/tickets/{ticket_id}", response_model=TicketResponse)
def get_ticket(ticket_id: str) -> TicketResponse:
    """Retrieve a single ticket by its ticket_id."""
    init_db()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM tickets WHERE ticket_id = ?",
            (ticket_id,),
        ).fetchone()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket {ticket_id} not found",
        )
    return _row_to_ticket(row)


@app.patch("/tickets/{ticket_id}/status", response_model=TicketResponse)
def update_ticket_status(
    ticket_id: str, payload: TicketStatusUpdate
) -> TicketResponse:
    """Update the status of an existing ticket."""
    init_db()
    with get_connection() as conn:
        cursor = conn.execute(
            "UPDATE tickets SET status = ? WHERE ticket_id = ?",
            (payload.status, ticket_id),
        )
        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Ticket {ticket_id} not found",
            )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM tickets WHERE ticket_id = ?",
            (ticket_id,),
        ).fetchone()
    return _row_to_ticket(row)
