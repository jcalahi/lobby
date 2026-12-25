import os

from psycopg import AsyncConnection
from psycopg_pool import AsyncConnectionPool

pool = AsyncConnectionPool[AsyncConnection](
    os.environ["DATABASE_URL"],
    open=False,
    # Replace connections that died, for example after a database restart.
    check=AsyncConnectionPool.check_connection,
)
