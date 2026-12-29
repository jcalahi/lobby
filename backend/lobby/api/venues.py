from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from lobby.db import pool
from lobby.store.venues import Venue, get_venue_by_slug

router = APIRouter()


async def find_venue(slug: str) -> Venue:
    async with pool.connection() as conn:
        venue = await get_venue_by_slug(conn, slug)
    if venue is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Venue not found.")
    return venue


UrlVenue = Annotated[Venue, Depends(find_venue)]


@router.get(
    "/venues/{slug}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(find_venue)],
)
async def get_venue_exists() -> None:
    """Tells the pages whether the venue in the URL exists."""
