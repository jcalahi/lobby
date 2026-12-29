from dataclasses import dataclass

from psycopg import AsyncConnection
from psycopg.rows import class_row


@dataclass
class Venue:
    id: int
    slug: str
    admin_password_hash: str


async def get_venue(conn: AsyncConnection, venue_id: int) -> Venue | None:
    async with conn.cursor(row_factory=class_row(Venue)) as cur:
        await cur.execute(
            "select id, slug, admin_password_hash from venues where id = %s",
            (venue_id,),
        )
        return await cur.fetchone()


async def get_venue_by_slug(conn: AsyncConnection, slug: str) -> Venue | None:
    async with conn.cursor(row_factory=class_row(Venue)) as cur:
        await cur.execute(
            "select id, slug, admin_password_hash from venues where slug = %s",
            (slug,),
        )
        return await cur.fetchone()


async def set_password_hash(
    conn: AsyncConnection, slug: str, password_hash: str
) -> bool:
    cur = await conn.execute(
        "update venues set admin_password_hash = %s where slug = %s",
        (password_hash, slug),
    )
    return cur.rowcount == 1
