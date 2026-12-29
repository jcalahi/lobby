# Lobby backend

**Stack:** Python 3.14 managed with [uv](https://docs.astral.sh/uv/),
[FastAPI](https://fastapi.tiangolo.com/) with [Pydantic](https://docs.pydantic.dev/latest/),
[psycopg 3](https://www.psycopg.org/psycopg3/docs/) with `psycopg_pool`, PostgreSQL via Postgres.app,
[Ruff](https://docs.astral.sh/ruff/) for formatting,
[bcrypt](https://pypi.org/project/bcrypt/). Raw SQL, no ORM. Async (`async def`) throughout.

Run every command here from the `backend` folder. See [ROADMAP.md](ROADMAP.md) for how it was built.

## First-time setup

You need [uv](https://docs.astral.sh/uv/) and a running PostgreSQL, for example [Postgres.app](https://postgresapp.com).

1. Create the database: `createdb lobby`
2. Create `backend/.env`. It is not committed:

   ```sh
   printf "DATABASE_URL=postgres://localhost:5432/lobby\nSECRET_KEY=$(openssl rand -hex 32)\n" > .env
   ```

   `SECRET_KEY` signs the admin cookie.

3. Start the server once, as shown below. It creates the tables.
4. Add a venue, then set its admin password:

   ```sh
   psql lobby -c "insert into venues (name, slug, admin_password_hash) values ('Riverside Pickleball', 'riverside', '')"
   uv run --env-file .env python -m lobby.set_password riverside
   ```

   Run the second command again to change the password. That also signs out every device.

   To add another venue, repeat both commands with its own name and slug. The slug is the first part of the venue's URLs, so don't use `api`, `assets`, `docs`, `health` or `redoc`.

   After 5 wrong passwords for a venue within a minute, signing in to it is blocked for that network address for up to a minute. IPv6 addresses in the same /64 count as one.

## Demo mode

Set the `DEMO` environment variable to let every visitor use the admin pages of the `riverside` venue without a password. Other venues still ask for theirs. Any value turns it on, even `0`. Everyone shares the same session and can change or end it, so don't run real sessions in this mode.

`render.yaml` turns it on for the online app. To require sign-in again, remove `DEMO` from that file and from the app's **Environment** settings in the Render dashboard.

## Running it

```sh
# server, reloads on save
uv run --env-file .env uvicorn lobby.main:app --reload --port 8080 --timeout-graceful-shutdown 1

# check and format
uv run ruff check
uv run ruff format
```

The timeout closes open live streams when the server stops or reloads. Without it, the server waits for them forever.

The endpoints are listed at <http://localhost:8080/docs>. They all start with `/api`, except `/health`.

If you build the frontend first, this server also serves the pages, as it does online.

## Putting it online

[render.yaml](../render.yaml) sets up [Render](https://render.com) with one app, which serves the pages and the API over HTTPS, and one database. Both use the free plan.

1. In the Render dashboard, create a Blueprint from this repository. Render then deploys each change to `main`.
2. The database only accepts connections from the app. In its **Networking** settings in the dashboard, allow your own IP address, with `/32` at the end, for step 4.
3. Copy the **External Database URL** from the database's **Connect** menu. It only shows once an IP address is allowed. Treat it like a password. The internal URL doesn't work from your computer.
4. From `backend` on your own computer, add the venue and set its admin password. In PowerShell, use `$env:DATABASE_URL = "..."` for the first line:

   ```sh
   export DATABASE_URL="<External Database URL>"
   uv run python -c "import os, psycopg; psycopg.connect(os.environ['DATABASE_URL'], autocommit=True).execute('insert into venues (name, slug, admin_password_hash) values (%s, %s, %s)', ('Riverside Pickleball', 'riverside', ''))"
   uv run python -m lobby.set_password riverside
   ```

5. Remove your IP address from the database's settings again.

Good to know:

- The free app sleeps after 15 minutes without requests, and takes about a minute to wake up. During a session, open pages send a request every 5 minutes to keep it awake.
- The free database expires after 30 days, and is deleted 14 days later. Upgrade it to keep the admin login.
- Changing `SECRET_KEY` signs out every device.
- Run only one instance. Sign-in attempts are counted in memory.

## Structure

```
backend/
├── migrations/          SQL files, run in order on startup
└── lobby/
    ├── main.py            Creates the app, runs migrations and starts the listener
    ├── db.py              Connection pool
    ├── migrate.py         Runs each new file in migrations/ once
    ├── events.py          Announces changes and wakes the live streams
    ├── queue.py           Rotation engine: who plays next, and the team split
    ├── set_password.py    Command that sets a venue's admin password
    ├── store/             Queries, one file per table or view
    └── api/               Endpoints, request and response models, sign-in
```

- `api` handles HTTP requests, and calls `store` and `queue`.
- `store` runs the queries and knows nothing about HTTP.
- `queue` runs no queries and knows nothing about HTTP. It only uses the `Player` type from `store`.
