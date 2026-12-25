import asyncio
import hmac
import os
import time
from typing import Annotated

import bcrypt
from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field

from lobby.db import pool
from lobby.store.sessions import get_session
from lobby.store.venues import Venue, get_venue, get_venue_by_slug

SECRET_KEY = os.environ["SECRET_KEY"]
COOKIE_NAME = "lobby_admin"
COOKIE_SECONDS = 30 * 24 * 60 * 60

router = APIRouter()


class Login(BaseModel):
    slug: str
    # bcrypt accepts at most 72 bytes.
    password: str = Field(max_length=72)


def sign(venue: Venue, expires_at: int) -> str:
    # The password hash is part of the key, so a new password makes old cookies invalid.
    key = SECRET_KEY + venue.admin_password_hash
    message = f"{venue.id}.{expires_at}"
    return hmac.new(key.encode(), message.encode(), "sha256").hexdigest()


async def require_admin(
    cookie: Annotated[str, Cookie(alias=COOKIE_NAME)] = "",
) -> Venue:
    """The venue the admin is signed in to. The cookie is "venue id.expiry.signature"."""
    error = HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        "You're signed out. Refresh the page to sign in again.",
    )
    try:
        venue_id, expires_at, signature = cookie.split(".")
        async with pool.connection() as conn:
            venue = await get_venue(conn, int(venue_id))
        expires = int(expires_at)
    except ValueError:
        raise error

    if venue is None or expires < time.time():
        raise error
    if not hmac.compare_digest(sign(venue, expires).encode(), signature.encode()):
        raise error
    return venue


Admin = Annotated[Venue, Depends(require_admin)]


async def require_session_admin(session_id: int, venue: Admin) -> None:
    async with pool.connection() as conn:
        session = await get_session(conn, session_id)
    if session is None or session.venue_id != venue.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Session not found.")


@router.post("/admin/login", status_code=status.HTTP_204_NO_CONTENT)
async def post_login(body: Login, request: Request, response: Response) -> None:
    async with pool.connection() as conn:
        venue = await get_venue_by_slug(conn, body.slug)

    # bcrypt is slow on purpose, so it runs in a thread to keep the server responsive.
    if venue is None or not await asyncio.to_thread(
        bcrypt.checkpw, body.password.encode(), venue.admin_password_hash.encode()
    ):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong password.")

    expires_at = int(time.time()) + COOKIE_SECONDS
    response.set_cookie(
        COOKIE_NAME,
        f"{venue.id}.{expires_at}.{sign(venue, expires_at)}",
        max_age=COOKIE_SECONDS,
        httponly=True,
        samesite="lax",
        secure=request.url.scheme == "https",
    )


@router.get(
    "/admin/me",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
async def get_me() -> None:
    """Tells the admin page whether this device is signed in."""
