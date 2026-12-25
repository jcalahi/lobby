import asyncio
import logging
from contextlib import asynccontextmanager

import psycopg
from fastapi import FastAPI
from fastapi.responses import JSONResponse

from lobby.api import auth, games, live, players, sessions
from lobby.db import pool
from lobby.events import listen_for_changes
from lobby.migrate import migrate

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await pool.open(wait=True, timeout=5)
    await migrate(pool)
    listener = asyncio.create_task(listen_for_changes())
    yield
    listener.cancel()
    await pool.close()


app = FastAPI(lifespan=lifespan)
app.include_router(auth.router)
app.include_router(sessions.router)
app.include_router(players.router)
app.include_router(games.router)
app.include_router(live.router)


@app.get("/health")
async def health():
    try:
        async with pool.connection(timeout=2) as conn:
            await conn.execute("select 1")
    except psycopg.OperationalError:
        return JSONResponse({"status": "database unavailable"}, status_code=503)

    return {"status": "ok"}
