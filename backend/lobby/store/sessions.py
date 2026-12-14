from dataclasses import dataclass
from datetime import datetime

from psycopg import AsyncConnection
from psycopg.rows import class_row


@dataclass
class Session:
    id: int
    venue_id: int
    name: str
    court_count: int
    status: str
    started_at: datetime
    ended_at: datetime | None


async def create_session(
    conn: AsyncConnection, venue_id: int, name: str, court_count: int
) -> Session | None:
    async with conn.cursor(row_factory=class_row(Session)) as cur:
        await cur.execute(
            """
            insert into sessions (venue_id, name, court_count)
            values (%s, %s, %s)
            returning id, venue_id, name, court_count, status, started_at, ended_at
            """,
            (venue_id, name, court_count),
        )
        return await cur.fetchone()
