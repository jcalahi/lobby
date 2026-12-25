from dataclasses import dataclass
from datetime import datetime

from psycopg import AsyncConnection
from psycopg.rows import class_row

from lobby.store.players import Player


@dataclass
class Game:
    id: int
    session_id: int
    court_number: int
    team_a_player1_id: int
    team_a_player2_id: int
    team_b_player1_id: int
    team_b_player2_id: int
    started_at: datetime
    ended_at: datetime | None
    winner: str | None


async def create_game(
    conn: AsyncConnection,
    session_id: int,
    court_number: int,
    team_a: list[Player],
    team_b: list[Player],
) -> Game:
    async with conn.cursor(row_factory=class_row(Game)) as cur:
        await cur.execute(
            """
        insert into games (session_id, court_number, team_a_player1_id, team_a_player2_id, team_b_player1_id, team_b_player2_id) values (%s, %s, %s, %s, %s, %s)
        returning *
        """,
            (session_id, court_number, *[player.id for player in team_a + team_b]),
        )

        game = await cur.fetchone()
        assert game is not None
        return game


async def list_busy_courts(conn: AsyncConnection, session_id: int) -> list[int]:
    cur = await conn.execute(
        "select court_number from games where session_id = %s and ended_at is null",
        (session_id,),
    )
    return [row[0] for row in await cur.fetchall()]


async def end_game(
    conn: AsyncConnection, session_id: int, game_id: int, winner: str | None
) -> Game | None:
    async with conn.cursor(row_factory=class_row(Game)) as cur:
        await cur.execute(
            """
            update games set ended_at = now(), winner = %s where id = %s and session_id = %s and ended_at is null returning *
            """,
            (winner, game_id, session_id),
        )
        return await cur.fetchone()


async def list_running_games(conn: AsyncConnection, session_id: int) -> list[Game]:
    async with conn.cursor(row_factory=class_row(Game)) as cur:
        await cur.execute(
            """
            select * from games
            where session_id = %s and ended_at is null
            order by court_number
            """,
            (session_id,),
        )
        return await cur.fetchall()
