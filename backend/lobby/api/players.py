from fastapi import APIRouter, HTTPException, status
from psycopg.errors import ForeignKeyViolation
from pydantic import BaseModel, Field

from lobby.db import pool
from lobby.events import notify_change
from lobby.store.players import Player, create_player, list_queue
from lobby.store.sessions import get_session

router = APIRouter()


class PlayerCreate(BaseModel):
    name: str = Field(min_length=1)


@router.post("/sessions/{session_id}/players", status_code=status.HTTP_201_CREATED)
async def post_player(session_id: int, body: PlayerCreate) -> Player:
    try:
        async with pool.connection() as conn:
            await notify_change(conn)
            return await create_player(conn, session_id, body.name)
    except ForeignKeyViolation:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Session not found.")


@router.get("/sessions/{session_id}/queue")
async def get_queue(session_id: int) -> list[Player]:
    async with pool.connection() as conn:
        if await get_session(conn, session_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Session not found.")
        return await list_queue(conn, session_id)
