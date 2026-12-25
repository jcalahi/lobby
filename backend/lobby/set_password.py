"""Sets a venue's admin password: python -m lobby.set_password riverside"""

import asyncio
import os
import sys
from getpass import getpass

import bcrypt
from psycopg import AsyncConnection

from lobby.store.venues import set_password_hash

MIN_LENGTH = 8


async def main(slug: str) -> None:
    password = getpass("New password: ")
    if len(password) < MIN_LENGTH:
        sys.exit(f"Use at least {MIN_LENGTH} characters.")
    if getpass("Repeat it: ") != password:
        sys.exit("The passwords don't match.")

    password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    async with await AsyncConnection.connect(os.environ["DATABASE_URL"]) as conn:
        if not await set_password_hash(conn, slug, password_hash):
            sys.exit(f"No venue with the slug {slug}.")
    print("Password saved. Every device has to sign in again.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python -m lobby.set_password <venue slug>")
    # psycopg does not work with the default event loop on Windows.
    asyncio.run(main(sys.argv[1]), loop_factory=asyncio.SelectorEventLoop)
