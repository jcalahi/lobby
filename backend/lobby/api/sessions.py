from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, StringConstraints

from lobby.api.auth import Admin, require_session_admin
from lobby.db import pool
from lobby.events import notify_change
from lobby.store.players import Player, list_queue
from lobby.store.sessions import (
    MAX_COURTS,
    Session,
    add_court,
    create_session,
    end_session,
    get_session,
    lock_session,
)

router = APIRouter()

SessionName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=30)
]


class SessionCreate(BaseModel):
    name: SessionName
    court_count: int = Field(ge=1)


class CourtCreate(BaseModel):
    court_number: int = Field(le=MAX_COURTS)


@router.post("/venues/{slug}/sessions", status_code=status.HTTP_201_CREATED)
async def post_session(body: SessionCreate, venue: Admin) -> Session:
    async with pool.connection() as conn:
        await notify_change(conn)
        return await create_session(conn, venue.id, body.name, body.court_count)


@router.get("/sessions/{session_id}/queue")
async def get_queue(session_id: int) -> list[Player]:
    async with pool.connection() as conn:
        if await get_session(conn, session_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Session not found.")
        return await list_queue(conn, session_id)


@router.post(
    "/sessions/{session_id}/courts",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_session_admin)],
)
async def post_court(session_id: int, body: CourtCreate) -> None:
    async with pool.connection() as conn:
        await add_court(conn, session_id, body.court_number)
        await notify_change(conn)


@router.post(
    "/sessions/{session_id}/end",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_session_admin)],
)
async def post_end_session(session_id: int) -> None:
    async with pool.connection() as conn:
        if await lock_session(conn, session_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "No running session found.")
        await end_session(conn, session_id)
        await notify_change(conn)
