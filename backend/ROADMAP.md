# Lobby backend — roadmap

Go + PostgreSQL, written by hand to learn both. One milestone at a time:
read the brief, build it, check it with the "Done when" step, then ask for a review.

**Stack:** Go 1.26 standard library (`net/http`, `encoding/json`, `embed`, `testing`),
[pgx v5](https://pkg.go.dev/github.com/jackc/pgx/v5) with `pgxpool`, PostgreSQL via Postgres.app,
[bcrypt](https://pkg.go.dev/golang.org/x/crypto/bcrypt). No web framework, no ORM.

## Folder structure

Start with just `cmd/server/main.go` and add folders when a milestone needs them.

```
backend/
  go.mod
  ROADMAP.md
  cmd/
    server/
      main.go            # reads config, connects to the DB, sets up routes, starts the server
  internal/              # code only this app can import
    db/
      db.go              # connect: create the pgxpool from DATABASE_URL
      migrate.go         # runs the embedded .sql files in order
      migrations/
        001_init.sql     # tables, constraints, indexes
    queue/               # rotation engine: plain Go, no database, no HTTP
      queue.go
      queue_test.go
    store/               # every SQL query lives here, one file per table
      sessions.go
      players.go
      games.go
    api/                 # HTTP: routes, handlers, JSON helpers, middleware
      routes.go
      sessions.go
      players.go
      games.go
      live.go            # SSE endpoint
      auth.go            # admin sign-in and the "admin only" middleware
      json.go            # writeJSON / readJSON / writeError helpers
```

How the pieces depend on each other (arrows point at what gets imported):

```
cmd/server → api → store → db
              ↘ queue ↙
```

- `queue` knows nothing about HTTP or SQL, so it's easy to test.
- `store` knows SQL but not HTTP.
- `api` turns HTTP requests into `store` and `queue` calls.

## Milestones

### ☑ 0. Hello server

Build `cmd/server/main.go` with `GET /health` that returns `{"status":"ok"}`.

- Learn: modules (`go mod init`), packages, `main`, `http.NewServeMux`, `http.HandlerFunc`, `json.NewEncoder`.
- Read: [A Tour of Go](https://go.dev/tour) (Basics + Methods), [Routing enhancements in Go 1.22](https://go.dev/blog/routing-enhancements).
- Done when: `go run ./cmd/server` then `curl localhost:8080/health` prints `{"status":"ok"}`.

### ☑ 1. Connect to Postgres

Create the `lobby` database. Read `DATABASE_URL` from the environment, open a `pgxpool`, and make `/health` ping the database.

- Learn: `os.Getenv`, `context.Context`, returning and wrapping errors (`fmt.Errorf("...: %w", err)`), `defer pool.Close()`.
- Read: [Go blog: context](https://go.dev/blog/context), [pgxpool docs](https://pkg.go.dev/github.com/jackc/pgx/v5/pgxpool).
- Setup: `createdb lobby`, then `export DATABASE_URL=postgres://localhost:5432/lobby`.
- Done when: `/health` says ok with Postgres.app running, and returns an error status after you stop Postgres.app.

### ☐ 2. Schema by hand

Write `internal/db/migrations/001_init.sql` and run it with `psql lobby -f ...`. Insert a few rows by hand and query them.

Tables:

- `venues`: name, slug (unique), admin password hash
- `sessions`: venue, name, court count, status, started/ended times
- `players`: session, name, `partner_id`, `queued_at`, `sitting_out`, `left_at`
- `games`: session, court number, 4 player ids (team A × 2, team B × 2), `started_at`, `ended_at`, `winner` (`'A'`, `'B'` or null)

- Learn: `bigint generated always as identity`, `text`, `timestamptz`, `references ... on delete`, `unique`, `check (...)`, indexes.
- Read: [Postgres tutorial](https://www.postgresql.org/docs/current/tutorial.html) (part I), [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html).
- Done when: you can insert a venue, a session, 8 players and a game in `psql`, and the database rejects bad data (a `winner` of `'C'`, a game on a session that doesn't exist).
- Stretch: a partial unique index so a player can't be in two unfinished games.

### ☐ 3. Migration runner

Embed the `migrations/` folder and run each file once at startup, in order. Record what ran in a `schema_migrations` table.

- Learn: `//go:embed`, `fs.ReadDir`, sorting, running each file inside a transaction (`pool.Begin`, `tx.Commit`, `defer tx.Rollback`).
- Read: [embed package](https://pkg.go.dev/embed), [Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html).
- Done when: on an empty database, starting the server creates the tables, and starting it again does nothing.

### ☐ 4. First real endpoints

- `POST /sessions` creates a session.
- `POST /sessions/{id}/players` adds a player.
- `GET /sessions/{id}/queue` lists waiting players in queue order.

Put the SQL in `internal/store`, the HTTP in `internal/api`.

- Learn: structs with `json:"..."` tags, `json.NewDecoder(r.Body)`, `r.PathValue("id")`, `INSERT ... RETURNING`, `pool.Query` + `rows.Scan` (or `pgx.CollectRows`), HTTP status codes (201, 400, 404).
- Read: [pgx: CollectRows](https://pkg.go.dev/github.com/jackc/pgx/v5#CollectRows), [Effective Go](https://go.dev/doc/effective_go) (Errors, Structs).
- Done when: with `curl` you can create a session, add 8 players and get them back in order. Bad JSON returns 400.

### ☐ 5. Rotation engine (`internal/queue`)

Plain functions, no database, with table-driven tests:

- Group locked partners into one spot.
- Pick the next 4 from the front: a pair that doesn't fit is skipped and keeps its place.
- Split the 4 into two teams: locked pairs always stay together.
- Sitting-out players are skipped.

This is the same logic as `frontend/src/lib/queue.ts`. That file is a useful reference.

- Learn: slices, maps, `for range`, writing small pure functions, `testing`, `t.Run`, table-driven tests, `go test ./...`.
- Read: [Table-driven tests](https://go.dev/wiki/TableDrivenTests).
- Done when: `go test ./internal/queue` passes, with cases for 0–3 players waiting, a pair at the front, a pair that doesn't fit, and two pairs.

### ☐ 6. End game (the big one)

`POST /sessions/{id}/games/{gameId}/end` with `{"winner":"A"}`, `"B"` or no result. In **one transaction**:

1. Save the result and `ended_at`.
2. Put the 4 players back in the queue (new `queued_at`).
3. Pick the next 4 with the rotation engine and start a new game on the same court.

- Learn: transactions across several queries, `SELECT ... FOR UPDATE` so two "end game" calls at once can't take the same players, rollback on any error.
- Read: [Explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html).
- Done when: ending a game starts the next one right away, and if any step fails nothing changes.

### ☐ 7. Standings and the live snapshot

- A SQL **view** for standings: games played, wins and losses per player, from `games`.
- `GET /venues/{slug}/live` returns the courts, the queue (with who's in the next game) and the standings. The player page and both venue screens use this.

- Learn: `create view`, joins, `group by`, `count(*) filter (where ...)`, nested JSON structs in Go.
- Read: [Views](https://www.postgresql.org/docs/current/tutorial-views.html), [Aggregate functions](https://www.postgresql.org/docs/current/tutorial-agg.html).
- Done when: the snapshot matches what the frontend mocks show (`frontend/src/mocks/sampleData.ts`).

### ☐ 8. Live updates

`GET /venues/{slug}/stream` sends a new snapshot over Server-Sent Events whenever something changes. After each change, run `NOTIFY session_changed`. The server `LISTEN`s and pushes to every open stream.

- Learn: goroutines, channels, `select`, `http.Flusher`, `r.Context().Done()` for closed connections, `pgx` `WaitForNotification`.
- Read: [MDN: Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events), [NOTIFY](https://www.postgresql.org/docs/current/sql-notify.html).
- Done when: `curl -N localhost:8080/venues/riverside/stream` prints a new snapshot every time you end a game in another terminal.

### ☐ 9. Admin sign-in

`POST /admin/login` checks the venue password and sets a cookie. Middleware protects every admin route. Player and screen endpoints stay public.

- Learn: `bcrypt.GenerateFromPassword` / `CompareHashAndPassword`, `http.SetCookie` (`HttpOnly`, `Secure`, `SameSite`), middleware as `func(http.Handler) http.Handler`.
- Read: [bcrypt](https://pkg.go.dev/golang.org/x/crypto/bcrypt), [MDN: Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie).
- Done when: admin routes return 401 without the cookie and work with it.

### ☐ 10. Connect the frontend

Replace `frontend/src/mocks/sampleData.ts` with the API and live stream, then delete the mocks.

## Open decisions

- **Team split:** when 4 players start a game, who plays with whom? Queue order (1 & 4 vs 2 & 3), random, or something else? Locked pairs always stay together. Decide before milestone 5.

## Working with Claude

Read first, then write. For each milestone:

1. Claude writes one small piece (a function or an endpoint), with comments explaining why each line is there.
2. You read it and ask about anything unclear.
3. You change it: Claude gives a small task that builds on it. Breaking it on purpose (remove a line, see what happens) counts too.
4. You write the next similar piece yourself, and Claude reviews it.

Over time Claude writes less and you write more. Stuck on your own piece? Ask for a hint: a nudge first, then which function or SQL feature to look at, then a small example.
