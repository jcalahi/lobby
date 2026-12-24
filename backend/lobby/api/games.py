from fastapi import APIRouter, HTTPException, status
from psycopg import AsyncConnection

from lobby.db import pool
from lobby.queue import GAME_SIZE, group_into_spots, pick_next_game, split_teams
from lobby.store.games import Game, create_game, list_busy_courts
from lobby.store.players import list_queue
from lobby.store.sessions import get_session

router = APIRouter()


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
        session = await get_session(conn, session_id)
        if session is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Session not found.")

        busy_courts = await list_busy_courts(conn, session_id)
        games: list[Game] = []

        for court_number in range(1, session.court_count + 1):
            if court_number in busy_courts:
                continue

            game = await start_game(conn, session_id, court_number)
            if game is None:
                break
            games.append(game)

        return games
