import logging
from pathlib import Path

from psycopg_pool import AsyncConnectionPool

logger = logging.getLogger(__name__)

MIGRATIONS_DIR = Path(__file__).parent.parent / "migrations"


async def migrate(pool: AsyncConnectionPool) -> None:
    async with pool.connection() as conn:
        async with conn.transaction():
            await conn.execute(
                """
                create table if not exists schema_migrations (
                    name text primary key,
                    applied_at timestamptz not null default now()
                )
                """
            )

        for path in sorted(MIGRATIONS_DIR.glob("*.sql")):
            async with conn.transaction():
                cur = await conn.execute(
                    "select 1 from schema_migrations where name = %s", (path.name,)
                )

                if await cur.fetchone():
                    continue

                await conn.execute(path.read_bytes())
                await conn.execute(
                    "insert into schema_migrations (name) values (%s)", (path.name,)
                )

            logger.info("Applied migration %s", path.name)
