from dataclasses import dataclass
from datetime import datetime

from psycopg import AsyncConnection
from psycopg.rows import class_row

# Same as MAX_COURTS in frontend/src/lib/courts.ts.
MAX_COURTS = 12


@dataclass
class Session:
    id: int
    venue_id: int
    name: str
    court_count: int
    started_at: datetime
    ended_at: datetime | None


async def create_session(
    conn: AsyncConnection, venue_id: int, name: str, court_count: int
) -> Session:
    async with conn.cursor(row_factory=class_row(Session)) as cur:
        await cur.execute(
            """
            insert into sessions (venue_id, name, court_count)
            values (%s, %s, %s)
            returning id, venue_id, name, court_count, started_at, ended_at
            """,
            (venue_id, name, court_count),
        )
        session = await cur.fetchone()
        assert session is not None
        return session


async def get_session(conn: AsyncConnection, session_id: int) -> Session | None:
    async with conn.cursor(row_factory=class_row(Session)) as cur:
        await cur.execute(
            """
            select id, venue_id, name, court_count, started_at, ended_at from sessions where id = %s
            """,
            (session_id,),
        )
        return await cur.fetchone()


async def lock_session(conn: AsyncConnection, session_id: int) -> Session | None:
    async with conn.cursor(row_factory=class_row(Session)) as cur:
        await cur.execute(
            "select * from sessions where id = %s and ended_at is null for update",
            (session_id,),
        )
        return await cur.fetchone()


async def get_live_session(conn: AsyncConnection, slug: str) -> Session | None:
    async with conn.cursor(row_factory=class_row(Session)) as cur:
        await cur.execute(
            """
            select sessions.*
            from sessions
            join venues on venues.id = sessions.venue_id
            where venues.slug = %s and sessions.ended_at is null
            order by sessions.started_at desc
            limit 1
            """,
            (slug,),
        )
        return await cur.fetchone()


async def add_court(conn: AsyncConnection, session_id: int, court_number: int) -> None:
    # Does nothing if another device already added this court.
    await conn.execute(
        """
        update sessions set court_count = court_count + 1
        where id = %s and court_count + 1 = %s
        """,
        (session_id, court_number),
    )


async def end_session(conn: AsyncConnection, session_id: int) -> None:
    await conn.execute(
        "update games set ended_at = now() where session_id = %s and ended_at is null",
        (session_id,),
    )
    await conn.execute(
        "update sessions set ended_at = now() where id = %s", (session_id,)
    )
