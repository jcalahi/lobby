# Lobby backend — roadmap

Python + PostgreSQL, written by hand to learn both. One milestone at a time:
read the brief, build it, check it with the "Done when" step, then ask for a review.

The first version was written in Go and is kept under the `go-backend` git tag
(`git show go-backend:backend/internal/db/migrate.go`, for example).

**Stack:** Python 3.14 managed with [uv](https://docs.astral.sh/uv/),
[FastAPI](https://fastapi.tiangolo.com/) with [Pydantic](https://docs.pydantic.dev/latest/),
[psycopg 3](https://www.psycopg.org/psycopg3/docs/) with `psycopg_pool`, PostgreSQL via Postgres.app,
[Ruff](https://docs.astral.sh/ruff/) for formatting,
[bcrypt](https://pypi.org/project/bcrypt/). Raw SQL, no ORM. Async (`async def`) throughout.

## Running it

```sh
cd backend
# server, reloads on save
uv run --env-file .env uvicorn lobby.main:app --reload --port 8080 --timeout-graceful-shutdown 1

# format every file
uv run ruff format
```

The timeout closes open live streams when the server stops or reloads. Without it, the server waits for them forever.

`.env` is not committed. It holds:

- `DATABASE_URL=postgres://localhost:5432/lobby`
- `SECRET_KEY`, which signs the admin cookie. Create one with `printf "\nSECRET_KEY=$(openssl rand -hex 32)\n" >> .env`.

Set a venue's admin password, using its slug. This also signs out every device:

```sh
uv run --env-file .env python -m lobby.set_password riverside
```

## Folder structure

Add files and folders when a milestone needs them.

```
backend/
  pyproject.toml         # project and dependencies (like go.mod)
  uv.lock                # exact versions (like go.sum)
  ROADMAP.md
  migrations/
    001_init.sql         # tables, constraints, indexes
  lobby/                 # the app's package
    __init__.py
    main.py              # creates the FastAPI app; on startup opens the pool and runs migrations
    db.py                # create the connection pool from DATABASE_URL
    migrate.py           # runs migrations/*.sql in order
    set_password.py      # command that sets a venue's admin password
    queue.py             # rotation engine: plain Python, no database, no HTTP
    store/               # every SQL query lives here, one file per table
      __init__.py
      sessions.py
      players.py
      games.py
    api/                 # HTTP: routers, request/response models, auth
      __init__.py
      sessions.py
      players.py
      games.py
      live.py            # SSE endpoint
      auth.py            # admin sign-in and the "admin only" dependency
```

How the pieces depend on each other (arrows point at what gets imported):

```
main → api → store → db
        ↘ queue ↙
```

- `queue` knows nothing about HTTP or SQL, so you can run it on its own.
- `store` knows SQL but not HTTP.
- `api` turns HTTP requests into `store` and `queue` calls.

## Milestones

Do milestone 10 before milestone 9. The numbers stay the same so they match the GitHub issues.

### ☑ 0. Hello server

Build `lobby/main.py` with `GET /health` that returns `{"status": "ok"}`.

- Learn: `uv init` / `uv add` / `uv run`, packages and `__init__.py`, `FastAPI()`, decorators (`@app.get`), type hints.
- Read: [The Python Tutorial](https://docs.python.org/3/tutorial/) (sections 3–6), [FastAPI: First Steps](https://fastapi.tiangolo.com/tutorial/first-steps/).
- Done when: `uv run fastapi dev lobby/main.py --port 8080` then `curl localhost:8080/health` prints `{"status":"ok"}`.

### ☑ 1. Connect to Postgres

Read `DATABASE_URL` from the environment, open an `AsyncConnectionPool` when the app starts (and close it when it stops), and make `/health` run `select 1`.

- Learn: `os.environ`, `async def` / `await`, `async with`, FastAPI's `lifespan`, `try` / `except`, returning a 503 with `JSONResponse(status_code=...)`.
- Read: [FastAPI: Concurrency and async/await](https://fastapi.tiangolo.com/async/), [FastAPI: Lifespan events](https://fastapi.tiangolo.com/advanced/events/), [psycopg: Connection pools](https://www.psycopg.org/psycopg3/docs/advanced/pool.html), [Python tutorial: Errors and exceptions](https://docs.python.org/3/tutorial/errors.html).
- Done when: `/health` says ok with Postgres.app running, and returns a 503 after you stop Postgres.app.

### ☑ 2. Schema by hand

Write `migrations/001_init.sql` and run it with `psql lobby -f ...`. Insert a few rows by hand and query them. Done during the Go version; the SQL carries over unchanged.

Tables:

- `venues`: name, slug (unique), admin password hash
- `sessions`: venue, name, court count, started/ended times (no `ended_at` = still running)
- `players`: session, name, `partner_id`, `queued_at`, `sitting_out`, `left_at`
- `games`: session, court number, 4 player ids (team A × 2, team B × 2), `started_at`, `ended_at`, `winner` (`'A'`, `'B'` or null)

- Learn: `bigint generated always as identity`, `text`, `timestamptz`, `references ... on delete`, `unique`, `check (...)`, indexes.
- Read: [Postgres tutorial](https://www.postgresql.org/docs/current/tutorial.html) (part I), [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html).
- Done when: you can insert a venue, a session, 8 players and a game in `psql`, and the database rejects bad data (a `winner` of `'C'`, a game on a session that doesn't exist).
- Stretch: a partial unique index so a player can't be in two unfinished games.

### ☑ 3. Migration runner

Read the `.sql` files in `migrations/` and run each one once at startup, in order. Record what ran in a `schema_migrations` table.

- Learn: `pathlib.Path` (`Path(__file__).parent`, `.glob("*.sql")`, `.read_text()`), `sorted`, transactions with `async with conn.transaction():` (commits at the end, rolls back on any exception).
- Read: [pathlib](https://docs.python.org/3/library/pathlib.html), [psycopg: Transactions](https://www.psycopg.org/psycopg3/docs/basic/transactions.html), [Postgres: Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html).
- Done when: on an empty database, starting the server creates the tables, and starting it again does nothing.

### ☑ 4. First real endpoints

Issue: [#5](https://github.com/jcalahi/lobby/issues/5)

- `POST /sessions` creates a session.
- `POST /sessions/{id}/players` adds a player.
- `GET /sessions/{id}/queue` lists waiting players in queue order (`order by queued_at, id`, because players requeued together share a `queued_at`).

Put the SQL in `lobby/store`, the HTTP in `lobby/api` (one `APIRouter` per file, included in `main.py`).

- Learn: Pydantic `BaseModel` for request and response bodies, path parameters (`session_id: int`), `APIRouter`, query parameters with `%s` placeholders (never f-strings in SQL), `INSERT ... RETURNING`, `fetchone` / `fetchall` with `class_row`, `HTTPException`, status codes (201, 404, 422).
- Read: [FastAPI: Request body](https://fastapi.tiangolo.com/tutorial/body/), [FastAPI: Bigger applications](https://fastapi.tiangolo.com/tutorial/bigger-applications/), [psycopg: Passing parameters](https://www.psycopg.org/psycopg3/docs/basic/params.html), [psycopg: Row factories](https://www.psycopg.org/psycopg3/docs/advanced/rows.html).
- Done when: with `curl` (or `/docs`) you can create a session, add 8 players and get them back in order. Bad JSON returns 422, an unknown session returns 404.

### ☑ 5. Rotation engine (`lobby/queue.py`)

Issue: [#6](https://github.com/jcalahi/lobby/issues/6)

Plain functions, no database:

- Group locked partners into one spot.
- Pick the next 4 from the front: a pair that doesn't fit is skipped and keeps its place.
- Split the 4 into two teams at random. Locked pairs always stay together.
- Sitting-out players are skipped.

This is the same logic as `frontend/src/lib/queue.ts`. That file is a useful reference.

- Learn: `@dataclass`, lists, dicts, `for` loops, list comprehensions, small pure functions, `random.shuffle`.
- Read: [Python tutorial: Data structures](https://docs.python.org/3/tutorial/datastructures.html), [dataclasses](https://docs.python.org/3/library/dataclasses.html), [random](https://docs.python.org/3/library/random.html).
- Done when: running the functions with sample players gives the right result for 0–3 players waiting, a pair at the front, a pair that doesn't fit, and two pairs.

### ☑ 6. End game (the big one)

Issue: [#7](https://github.com/jcalahi/lobby/issues/7)

`POST /sessions/{id}/games` starts a game on every open court, as long as 4 players can be picked from the queue. The admin uses it to start the first games.

`POST /sessions/{id}/games/{game_id}/end` with `{"winner": "A"}`, `"B"` or no result. In **one transaction**:

1. Save the result and `ended_at`.
2. Put the 4 players back in the queue (new `queued_at`).
3. Pick the next 4 with the rotation engine and start a new game on the same court.

- Learn: transactions across several queries, `SELECT ... FOR UPDATE` so two "end game" calls at once can't take the same players, rollback on any exception, `Literal["A", "B"] | None` in a Pydantic model.
- Read: [Explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html), [psycopg: Transactions](https://www.psycopg.org/psycopg3/docs/basic/transactions.html).
- Done when: the first games start on every open court, ending a game starts the next one right away, and if any step fails nothing changes.

### ☑ 7. Standings and the live snapshot

Issue: [#8](https://github.com/jcalahi/lobby/issues/8)

- A SQL **view** for standings: games played, wins and losses per player, from `games`. Only count games with a winner, so a game ended without a result isn't a loss.
- `GET /venues/{slug}/live` returns the courts, the queue (with who's in the next game) and the standings. The player page and both venue screens use this.

- Learn: `create view`, joins, `group by`, `count(*) filter (where ...)`, nested Pydantic models.
- Read: [Views](https://www.postgresql.org/docs/current/tutorial-views.html), [Aggregate functions](https://www.postgresql.org/docs/current/tutorial-agg.html), [Pydantic: Models](https://docs.pydantic.dev/latest/concepts/models/).
- Done when: the snapshot matches what the frontend mocks show (`frontend/src/mocks/sampleData.ts`).

### ☑ 8. Live updates

Issue: [#9](https://github.com/jcalahi/lobby/issues/9)

`GET /venues/{slug}/stream` sends a new snapshot over Server-Sent Events whenever something changes. After each change, run `NOTIFY session_changed`. The server `LISTEN`s on its own connection and pushes to every open stream.

- Learn: async generators (`async def` + `yield`), `StreamingResponse` with `media_type="text/event-stream"`, `asyncio.Queue`, `asyncio.create_task`, `await request.is_disconnected()` for closed connections, psycopg `conn.notifies()`.
- Read: [MDN: Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events), [FastAPI: StreamingResponse](https://fastapi.tiangolo.com/advanced/custom-response/#streamingresponse), [psycopg: Asynchronous notifications](https://www.psycopg.org/psycopg3/docs/advanced/async.html#asynchronous-notifications), [asyncio](https://docs.python.org/3/library/asyncio.html), [NOTIFY](https://www.postgresql.org/docs/current/sql-notify.html).
- Done when: `curl -N localhost:8080/venues/riverside/stream` prints a new snapshot every time you end a game in another terminal.

### ☑ 10. Connect the frontend

Issue: [#12](https://github.com/jcalahi/lobby/issues/12)

**Part 1: the missing endpoints.** Each player change applies to both partners of a locked pair, except leaving.

- `POST /sessions/{id}/players/{player_id}/front` moves a player to the front of the queue.
- `POST /sessions/{id}/players/{player_id}/sit-out` and `/back`. Coming back puts them at the end of the queue.
- `POST` and `DELETE /sessions/{id}/players/{player_id}/partner` lock and unlock a pair.
- `POST /sessions/{id}/players/{player_id}/leave` removes a player from the queue and keeps their stats.
- `POST /sessions/{id}/end` ends the session and any running games, without a result.

**Part 2: the frontend.** Replace `frontend/src/mocks/sampleData.ts` with the API and live stream, then delete the mocks. The stream sends `null` while no session is running.

- Done when: every page shows real data and updates live.

### ☑ 9. Admin sign-in

Issue: [#10](https://github.com/jcalahi/lobby/issues/10)

Comes after milestone 10. **Finish it before the first venue uses Lobby:** until then, anyone can use the admin routes.

`POST /admin/login` checks the venue password and sets a cookie. A dependency protects every admin route. Player and screen endpoints stay public.

- Each venue has one shared password, stored only as a bcrypt hash. There are no personal accounts.
- An admin signs in once per device, and the cookie lasts 30 days.
- An admin can only change their own venue's sessions.
- Changing the password signs out every device.

- Learn: `uv add bcrypt`, `bcrypt.hashpw` / `bcrypt.checkpw`, `response.set_cookie(...)` (`httponly`, `secure`, `samesite`), FastAPI dependencies with `Depends(...)`.
- Read: [bcrypt](https://pypi.org/project/bcrypt/), [FastAPI: Dependencies](https://fastapi.tiangolo.com/tutorial/dependencies/), [FastAPI: Response cookies](https://fastapi.tiangolo.com/advanced/response-cookies/), [MDN: Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie).
- Done when: admin routes return 401 without the cookie and work with it, one venue's admin can't change another venue's session, and changing the password signs out every device.

## Working with Claude

You type every line yourself; Claude supplies it. For each step:

1. Claude gives the exact code to write (Python or SQL) in the chat, and where it goes. Claude doesn't edit the backend code.
2. You type it in by hand, not copy-paste, and ask about any line as you go.
3. You run it and check it with the step's "Done when". Claude can check it too.
