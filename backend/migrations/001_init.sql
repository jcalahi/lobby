-- 001_init.sql: the first version of the Lobby schema.
-- Run it by hand for now:  psql lobby -f internal/db/migrations/001_init.sql
-- (Milestone 3 will run it automatically when the server starts.)

-- A venue is a place that runs open play, e.g. "Riverside Pickleball".
-- One admin password per venue: whoever knows it runs the sessions.
create table venues (
  -- Every table gets a numeric id that Postgres fills in for you.
  -- "generated always as identity" = auto-increment (1, 2, 3, ...).
  -- "always" means you can't insert your own id by accident.
  -- bigint (not int) so it can never run out.
  id bigint generated always as identity primary key,

  -- "text" is Postgres' string type: no length limit, same speed as varchar.
  -- "not null" makes the column required.
  name text not null,

  -- The short name used in URLs: /venues/riverside/live.
  -- "unique" stops two venues from sharing a slug.
  -- The check only allows lowercase letters, digits and dashes,
  -- so a slug is always safe to put in a URL. (~ means "matches regex".)
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),

  -- Never store the password itself, only a bcrypt hash of it (milestone 9).
  admin_password_hash text not null,

  -- When the row was made. "timestamptz" stores an exact moment in time
  -- (always use it over "timestamp", which has no time zone).
  -- "default now()" fills it in if the insert leaves it out.
  created_at timestamptz not null default now()
);

-- A session is one open-play event at a venue, e.g. "Saturday Open Play".
create table sessions (
  id bigint generated always as identity primary key,

  -- Which venue runs this session. Must match an existing venues.id.
  -- Deleting a venue deletes its sessions too.
  venue_id bigint not null references venues (id) on delete cascade,

  name text not null,

  -- How many courts are in use. At least one.
  court_count integer not null check (court_count >= 1),

  -- 'active' while it runs, 'ended' when the admin ends it.
  status text not null default 'active' check (status in ('active', 'ended')),

  started_at timestamptz not null default now(),

  -- Empty (null) while the session is running.
  ended_at timestamptz
);

-- Postgres doesn't index foreign keys on its own.
-- This makes "all sessions for venue X" fast.
create index sessions_venue_id_idx on sessions (venue_id);

-- A player who joined a session. Players have no accounts:
-- The admin types their name when they arrive.
create table players (
  id bigint generated always as identity primary key,

  -- Which session they joined. Deleting a session deletes its players.
  session_id bigint not null references sessions (id) on delete cascade,

  name text not null,

  -- Locked partner: another row in this same table (a "self-reference").
  -- Null = playing solo. If the partner row is deleted, this goes back to null.
  -- The check stops a player from being their own partner.
  partner_id bigint references players(id) on delete set null,
  check (partner_id <> id),

  -- When they joined the session. Never changes.ABORT
  joined_at timestamptz not null default now(),

  -- Their place in line: the queue is sorted by this, oldest first.
  -- Reset to now() each time they finish a game, which sends them to the back.
  queued_at timestamptz not null default now(),

  -- True while they take a break. The rotation skips them.
  sitting_out boolean not null default false,

  --  When they went the game. Null while they're still here.
  left_at timestamptz,

  -- No two players with the same name in one session,
  -- so names on the screens are never ambiguous.
  unique (session_id, name)
);

-- One game on the court: two teams of two players.
create table games (
  id bigint generated always as identity primary key,

  session_id bigint not null references sessions (id) on delete cascade,

  -- Courts are numbered 1, 2, 3...
  -- The database can't compare this to sessions.court_count; Go checks that.
  court_number integer not null check (court_number >= 1),

  -- The four players. Each one must be a real row in players.
  team_a_player1_id bigint not null references players (id),
  team_a_player2_id bigint not null references players (id),
  team_b_player1_id bigint not null references players (id),
  team_b_player2_id bigint not null references players (id),

  started_at timestamptz not null default now(),

  -- Null while the game is being played.
  ended_at timestamptz,

  -- 'A' or 'B'. Null = no result yet, or the admin ended it without one.
  winner text check (winner in ('A', 'B')),

  -- Four different people: every pair of the four must differ (6 pairs).
  check (
    team_a_player1_id <> team_a_player2_id and
    team_a_player1_id <> team_b_player1_id and
    team_a_player1_id <> team_b_player2_id and
    team_a_player2_id <> team_b_player1_id and
    team_a_player2_id <> team_b_player2_id and
    team_b_player1_id <> team_b_player2_id
  ),

  -- A game can't end before it starts.
  check (ended_at >= started_at),

  -- A game in progress can't have a winner yet.
  check (ended_at is not null or winner is null)
);

-- A "partial" unique index: it only covers rows matching the where.
-- Result: each court has at most one unfinished game per session,
-- while finished games on that court can pile up freely.
create unique index games_one_per_court_idx
  on games (session_id, court_number)
  where ended_at is null;

-- For "all games in session X", (standings, history).
create index games_session_id_idx on games (session_id);
