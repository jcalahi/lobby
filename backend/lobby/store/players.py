from dataclasses import dataclass
from datetime import datetime

from psycopg import AsyncConnection
from psycopg.rows import class_row


@dataclass
class Player:
    id: int
    session_id: int
    name: str
    partner_id: int | None
    queued_at: datetime
    sitting_out: bool
    left_at: datetime | None


async def create_player(conn: AsyncConnection, session_id: int, name: str) -> Player:
    async with conn.cursor(row_factory=class_row(Player)) as cur:
        await cur.execute(
            """
              insert into players (session_id, name)
              values (%s, %s)
              returning id, session_id, name, partner_id, queued_at, sitting_out, left_at
            """,
            (session_id, name),
        )
        player = await cur.fetchone()
        assert player is not None
        return player


async def list_queue(conn: AsyncConnection, session_id: int) -> list[Player]:
    async with conn.cursor(row_factory=class_row(Player)) as cur:
        await cur.execute(
            """
            select id, session_id, name, partner_id, queued_at, sitting_out, left_at from players
            where session_id = %s
            and left_at is null
            and not exists (
              select 1 from games
              where games.ended_at is null
              and players.id in (
                team_a_player1_id, team_a_player2_id,
                team_b_player1_id, team_b_player2_id
              )
            )
            order by queued_at, id
            """,
            (session_id,),
        )
        return await cur.fetchall()


async def requeue_players(conn: AsyncConnection, player_ids: list[int]) -> None:
    await conn.execute(
        "update players set queued_at = now() where id = any(%s)", (player_ids,)
    )
