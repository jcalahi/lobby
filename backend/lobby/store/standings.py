from dataclasses import dataclass

from psycopg import AsyncConnection
from psycopg.rows import class_row


@dataclass
class Standing:
    player_id: int
    session_id: int
    name: str
    games_played: int
    wins: int
    losses: int


async def list_standings(conn: AsyncConnection, session_id: int) -> list[Standing]:
    async with conn.cursor(row_factory=class_row(Standing)) as cur:
        await cur.execute(
            "select * from standings where session_id = %s order by player_id",
            (session_id,),
        )
        return await cur.fetchall()
