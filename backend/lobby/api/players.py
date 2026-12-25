from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import AsyncConnection
from psycopg.errors import UniqueViolation
from pydantic import BaseModel, Field

from lobby.api.auth import require_session_admin
from lobby.db import pool
from lobby.events import notify_change
from lobby.store.players import (
    Player,
    come_back,
    create_player,
    get_player,
    leave_session,
    lock_partners,
    move_to_front,
    sit_out,
    unlock_partners,
)
from lobby.store.sessions import lock_session

router = APIRouter(dependencies=[Depends(require_session_admin)])


class PlayerCreate(BaseModel):
    name: str = Field(min_length=1)


class PartnerLock(BaseModel):
    partner_id: int


@router.post("/sessions/{session_id}/players", status_code=status.HTTP_201_CREATED)
async def post_player(session_id: int, body: PlayerCreate) -> Player:
    try:
        async with pool.connection() as conn:
            await notify_change(conn)
            return await create_player(conn, session_id, body.name)
    except UniqueViolation:
        raise HTTPException(status.HTTP_409_CONFLICT, "That name is already taken.")


async def lock_player(conn: AsyncConnection, session_id: int, player_id: int) -> Player:
    """Locks the session, so no game can start while the player is being changed."""
    await lock_session(conn, session_id)
    player = await get_player(conn, session_id, player_id)
    if player is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Player not found.")
    return player


@router.post(
    "/sessions/{session_id}/players/{player_id}/front",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def post_front(session_id: int, player_id: int) -> None:
    async with pool.connection() as conn:
        player = await lock_player(conn, session_id, player_id)
        await move_to_front(conn, player)
        await notify_change(conn)


@router.post(
    "/sessions/{session_id}/players/{player_id}/sit-out",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def post_sit_out(session_id: int, player_id: int) -> None:
    async with pool.connection() as conn:
        player = await lock_player(conn, session_id, player_id)
        await sit_out(conn, player)
        await notify_change(conn)


@router.post(
    "/sessions/{session_id}/players/{player_id}/back",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def post_back(session_id: int, player_id: int) -> None:
    async with pool.connection() as conn:
        player = await lock_player(conn, session_id, player_id)
        await come_back(conn, player)
        await notify_change(conn)


@router.post(
    "/sessions/{session_id}/players/{player_id}/leave",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def post_leave(session_id: int, player_id: int) -> None:
    async with pool.connection() as conn:
        player = await lock_player(conn, session_id, player_id)
        await leave_session(conn, player)
        await notify_change(conn)


@router.post(
    "/sessions/{session_id}/players/{player_id}/partner",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def post_partner(session_id: int, player_id: int, body: PartnerLock) -> None:
    async with pool.connection() as conn:
        player = await lock_player(conn, session_id, player_id)
        partner = await lock_player(conn, session_id, body.partner_id)
        if player.id == partner.id or player.partner_id or partner.partner_id:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "These players can't pair up."
            )
        await lock_partners(conn, player, partner)
        await notify_change(conn)


@router.delete(
    "/sessions/{session_id}/players/{player_id}/partner",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_partner(session_id: int, player_id: int) -> None:
    async with pool.connection() as conn:
        player = await lock_player(conn, session_id, player_id)
        await unlock_partners(conn, player)
        await notify_change(conn)
