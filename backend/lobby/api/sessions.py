from fastapi import APIRouter, status
from pydantic import BaseModel, Field

from lobby.db import pool
from lobby.events import notify_change
from lobby.store.sessions import Session, create_session

router = APIRouter()


class SessionCreate(BaseModel):
    venue_id: int
    name: str = Field(min_length=1)
    court_count: int = Field(ge=1)


@router.post("/sessions", status_code=status.HTTP_201_CREATED)
async def post_session(body: SessionCreate) -> Session:
    async with pool.connection() as conn:
        await notify_change(conn)
        return await create_session(conn, body.venue_id, body.name, body.court_count)
