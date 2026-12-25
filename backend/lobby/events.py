import asyncio
import logging
import os

from psycopg import AsyncConnection, OperationalError

logger = logging.getLogger(__name__)

# One event per open stream. Setting it tells that stream to send a new snapshot.
streams: set[asyncio.Event] = set()


async def notify_change(conn: AsyncConnection) -> None:
    await conn.execute("notify session_changed")


def wake_streams() -> None:
    for changed in streams:
        changed.set()


async def listen_for_changes() -> None:
    while True:
        try:
            async with await AsyncConnection.connect(
                os.environ["DATABASE_URL"], autocommit=True
            ) as conn:
                await conn.execute("listen session_changed")
                # Catch up on anything missed while disconnected.
                wake_streams()
                async for _ in conn.notifies():
                    wake_streams()
        except OperationalError:
            logger.warning("Lost the database connection, retrying")
            await asyncio.sleep(1)
