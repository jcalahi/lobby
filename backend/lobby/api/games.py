from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import AsyncConnection
from pydantic import BaseModel

from lobby.api.auth import require_session_admin
from lobby.db import pool
from lobby.events import notify_change
from lobby.queue import GAME_SIZE, group_into_spots, pick_next_game, split_teams
from lobby.store.games import Game, create_game, end_game, list_running_games
from lobby.store.players import list_queue, requeue_players
from lobby.store.sessions import lock_session

router = APIRouter(dependencies=[Depends(require_session_admin)])


class GameEnd(BaseModel):
    winner: Literal["A", "B"] | None = None


class GameStart(BaseModel):
    player_ids: list[int]


async def start_game(
    conn: AsyncConnection, session_id: int, court_number: int
) -> Game | None:
    queue = await list_queue(conn, session_id)
    spots = pick_next_game(group_into_spots(queue))

    if sum(len(spot) for spot in spots) < GAME_SIZE:
        return None

    team_a, team_b = split_teams(spots)
    return await create_game(conn, session_id, court_number, team_a, team_b)


@router.post("/sessions/{session_id}/games", status_code=status.HTTP_201_CREATED)
async def post_games(session_id: int) -> list[Game]:
    async with pool.connection() as conn:
        session = await lock_session(conn, session_id)
        if session is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Session not found.")

        running_games = await list_running_games(conn, session_id)
        busy_courts = [game.court_number for game in running_games]
        games: list[Game] = []

        for court_number in range(1, session.court_count + 1):
            if court_number in busy_courts:
                continue

            game = await start_game(conn, session_id, court_number)
            if game is None:
                break
            games.append(game)

        await notify_change(conn)
        return games


@router.post(
    "/sessions/{session_id}/courts/{court_number}/games",
    status_code=status.HTTP_201_CREATED,
)
async def post_game(session_id: int, court_number: int, body: GameStart) -> Game:
    async with pool.connection() as conn:
        if await lock_session(conn, session_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Session not found.")

        running_games = await list_running_games(conn, session_id)
        if court_number in [game.court_number for game in running_games]:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "This court already has a game."
            )

        # Another device may have changed the queue since the admin saw these players.
        game = await start_game(conn, session_id, court_number)
        if game is None or set(body.player_ids) != {
            game.team_a_player1_id,
            game.team_a_player2_id,
            game.team_b_player1_id,
            game.team_b_player2_id,
        }:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "The next players have changed. Check them and try again.",
            )

        await notify_change(conn)
        return game


@router.post(
    "/sessions/{session_id}/games/{game_id}/end",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def post_end_game(session_id: int, game_id: int, body: GameEnd) -> None:
    async with pool.connection() as conn:
        await lock_session(conn, session_id)
        game = await end_game(conn, session_id, game_id, body.winner)
        if game is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "No running game found.")

        player_ids = [
            game.team_a_player1_id,
            game.team_a_player2_id,
            game.team_b_player1_id,
            game.team_b_player2_id,
        ]
        await requeue_players(conn, player_ids)
        await notify_change(conn)
