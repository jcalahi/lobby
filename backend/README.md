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

   After 5 wrong passwords within a minute, sign-in is blocked for that network address for up to a minute.

## Running it

```sh
# server, reloads on save
uv run --env-file .env uvicorn lobby.main:app --reload --port 8080 --timeout-graceful-shutdown 1

# check and format
uv run ruff check
uv run ruff format
```

The timeout closes open live streams when the server stops or reloads. Without it, the server waits for them forever.

The endpoints are listed at <http://localhost:8080/docs>.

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
