import asyncio
from collections.abc import AsyncIterator
from datetime import datetime

from fastapi import APIRouter, HTTPException, status
from fastapi.sse import EventSourceResponse
from pydantic import BaseModel

from lobby.db import pool
from lobby.events import streams
from lobby.queue import group_into_spots, pick_next_game
from lobby.store.games import list_running_games
from lobby.store.players import list_queue
from lobby.store.sessions import Session, get_live_session
from lobby.store.standings import Standing, list_standings

router = APIRouter()


class Court(BaseModel):
    game_id: int
    court_number: int
    team_a: list[str]
    team_b: list[str]
    started_at: datetime


class QueuedPlayer(BaseModel):
    id: int
    name: str
    partner_id: int | None
    queued_at: datetime
    sitting_out: bool
    games_played: int
    in_next_game: bool


class Live(BaseModel):
    session: Session
    courts: list[Court]
    queue: list[QueuedPlayer]
    standings: list[Standing]


async def load_live(slug: str) -> Live | None:
    async with pool.connection() as conn:
        # Every query below sees the data as it was at the same moment.
        await conn.execute("set transaction isolation level repeatable read")

        session = await get_live_session(conn, slug)
        if session is None:
            return None

        games = await list_running_games(conn, session.id)
        players = await list_queue(conn, session.id)
        standings = await list_standings(conn, session.id)

    names = {standing.player_id: standing.name for standing in standings}
    games_played = {standing.player_id: standing.games_played for standing in standings}
    next_game = pick_next_game(group_into_spots(players))
    next_ids = {player.id for spot in next_game for player in spot}

    courts = [
        Court(
            game_id=game.id,
            court_number=game.court_number,
            team_a=[names[game.team_a_player1_id], names[game.team_a_player2_id]],
            team_b=[names[game.team_b_player1_id], names[game.team_b_player2_id]],
            started_at=game.started_at,
        )
        for game in games
    ]
    queue = [
        QueuedPlayer(
            id=player.id,
            name=player.name,
            partner_id=player.partner_id,
            queued_at=player.queued_at,
            sitting_out=player.sitting_out,
            games_played=games_played[player.id],
            in_next_game=player.id in next_ids,
        )
        for player in players
    ]
    return Live(session=session, courts=courts, queue=queue, standings=standings)


@router.get("/venues/{slug}/live")
async def get_live(slug: str) -> Live:
    live = await load_live(slug)
    if live is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No running session found.")
    return live


# Sends null while no session is running, so screens can stay open between sessions.
@router.get("/venues/{slug}/stream", response_class=EventSourceResponse)
async def stream_live(slug: str) -> AsyncIterator[Live | None]:
    changed = asyncio.Event()
    streams.add(changed)
    try:
        while True:
            changed.clear()
            yield await load_live(slug)
            await changed.wait()
    finally:
        streams.remove(changed)
