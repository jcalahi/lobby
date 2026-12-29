import asyncio
import logging
from contextlib import asynccontextmanager
from pathlib import Path

import psycopg
from fastapi import APIRouter, FastAPI
from fastapi.responses import JSONResponse
from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from lobby.api import auth, games, live, players, sessions, venues
from lobby.db import pool
from lobby.events import listen_for_changes
from lobby.migrate import migrate

logging.basicConfig(level=logging.INFO)

FRONTEND_DIR = Path(__file__).parent.parent.parent / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
    await pool.open(wait=True, timeout=5)
    await migrate(pool)
    listener = asyncio.create_task(listen_for_changes())
    yield
    listener.cancel()
    await pool.close()


class RevalidatePages:
    """Makes browsers check for a new version of each page, so a deploy shows up at once.

    Files in /assets are left alone, because their names change with their contents.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["path"].startswith(("/api/", "/assets/")):
            await self.app(scope, receive, send)
            return

        async def send_with_header(message: Message) -> None:
            if message["type"] == "http.response.start":
                MutableHeaders(scope=message)["Cache-Control"] = "no-cache"
            await send(message)

        await self.app(scope, receive, send_with_header)


api = APIRouter(prefix="/api")
api.include_router(venues.router)
api.include_router(auth.router)
api.include_router(sessions.router)
api.include_router(players.router)
api.include_router(games.router)
api.include_router(live.router)

app = FastAPI(lifespan=lifespan)
app.add_middleware(RevalidatePages)
app.include_router(api)
# Serves the built frontend. In development, Vite serves it instead.
app.frontend("/", directory=FRONTEND_DIR, check_dir=False)


@app.get("/health")
async def health():
    try:
        async with pool.connection(timeout=2) as conn:
            await conn.execute("select 1")
    except psycopg.OperationalError:
        return JSONResponse({"status": "database unavailable"}, status_code=503)

    return {"status": "ok"}
