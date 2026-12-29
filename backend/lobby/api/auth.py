import asyncio
import hmac
import os
import time
from ipaddress import IPv6Address, ip_address, ip_network
from typing import Annotated

import bcrypt
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field

from lobby.db import pool
from lobby.store.sessions import get_session
from lobby.store.venues import Venue, get_venue, get_venue_by_slug

SECRET_KEY = os.environ["SECRET_KEY"]
COOKIE_SECONDS = 30 * 24 * 60 * 60
MAX_ATTEMPTS = 5
ATTEMPT_SECONDS = 60
# Render sets this variable on everything it runs.
ON_RENDER = "RENDER" in os.environ
# Set for a public demo: every visitor is the demo venue's admin, without signing in.
DEMO = "DEMO" in os.environ
DEMO_SLUG = "riverside"

# When each network address recently tried to sign in to each venue, by address and venue id.
# Cleared by the right password.
# Counted per address, so someone guessing can't lock out an admin who is elsewhere.
# Counted per venue, so signing in to one doesn't allow more guesses at another.
attempts: dict[tuple[str, int], list[float]] = {}

router = APIRouter()


class Login(BaseModel):
    # bcrypt accepts at most 72 bytes.
    password: str = Field(max_length=72)


def sign(venue: Venue, expires_at: int) -> str:
    # The password hash is part of the key, so a new password makes old cookies invalid.
    key = SECRET_KEY + venue.admin_password_hash
    message = f"{venue.id}.{expires_at}"
    return hmac.new(key.encode(), message.encode(), "sha256").hexdigest()


def get_cookie_name(venue: Venue) -> str:
    # One cookie per venue, so a device can be signed in to several.
    return f"lobby_admin_{venue.id}"


def check_signed_in(request: Request, venue: Venue) -> None:
    """Raises a 401 without a valid cookie for this venue: "expiry.signature"."""
    if DEMO and venue.slug == DEMO_SLUG:
        return

    error = HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        "You're signed out. Refresh the page to sign in again.",
    )
    cookie = request.cookies.get(get_cookie_name(venue), "")
    try:
        expires_at, signature = cookie.split(".")
        expires = int(expires_at)
    except ValueError:
        raise error

    if expires < time.time():
        raise error
    if not hmac.compare_digest(sign(venue, expires).encode(), signature.encode()):
        raise error


async def find_venue(slug: str) -> Venue:
    async with pool.connection() as conn:
        venue = await get_venue_by_slug(conn, slug)
    if venue is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Venue not found.")
    return venue


UrlVenue = Annotated[Venue, Depends(find_venue)]


async def require_admin(request: Request, venue: UrlVenue) -> Venue:
    """The venue in the URL, once this device is signed in to it."""
    check_signed_in(request, venue)
    return venue


Admin = Annotated[Venue, Depends(require_admin)]


async def require_session_admin(session_id: int, request: Request) -> None:
    async with pool.connection() as conn:
        session = await get_session(conn, session_id)
        if session is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Session not found.")
        venue = await get_venue(conn, session.venue_id)
    check_signed_in(request, venue)


def get_network_address(request: Request) -> str:
    address = request.client.host
    if ON_RENDER:
        # Cloudflare sets this header. Unlike X-Forwarded-For, visitors can't fake it.
        address = request.headers.get("cf-connecting-ip", address)

    # One IPv6 visitor usually has a whole /64 of addresses, so it counts as one.
    if isinstance(ip_address(address), IPv6Address):
        return str(ip_network((address, 64), strict=False))
    return address


def count_attempt(key: tuple[str, int]) -> None:
    now = time.monotonic()
    # Forget keys whose last attempt is too old to count.
    for other, times in list(attempts.items()):
        if now - times[-1] >= ATTEMPT_SECONDS:
            del attempts[other]

    recent = [at for at in attempts.get(key, []) if now - at < ATTEMPT_SECONDS]
    if len(recent) >= MAX_ATTEMPTS:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Too many wrong passwords. Try again in a minute.",
        )
    attempts[key] = [*recent, now]


@router.post("/venues/{slug}/admin/login", status_code=status.HTTP_204_NO_CONTENT)
async def post_login(
    body: Login, venue: UrlVenue, request: Request, response: Response
) -> None:
    # Counted before checking the password, so guesses sent all at once count too.
    key = (get_network_address(request), venue.id)
    count_attempt(key)

    # bcrypt is slow on purpose, so it runs in a thread to keep the server responsive.
    if not await asyncio.to_thread(
        bcrypt.checkpw, body.password.encode(), venue.admin_password_hash.encode()
    ):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong password.")

    attempts.pop(key, None)
    expires_at = int(time.time()) + COOKIE_SECONDS
    response.set_cookie(
        get_cookie_name(venue),
        f"{expires_at}.{sign(venue, expires_at)}",
        max_age=COOKIE_SECONDS,
        httponly=True,
        samesite="lax",
        secure=request.url.scheme == "https",
    )


@router.get(
    "/venues/{slug}/admin/me",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
async def get_me() -> None:
    """Tells the admin page whether this device is signed in to the venue."""
