# Lobby

Open-play sessions for doubles games. See [README.md](README.md) for features and routes, and [backend/README.md](backend/README.md) for running the backend and its structure.

## Checks

- Backend, from `backend`: `uv run ruff check && uv run ruff format --check`
- Frontend, from `frontend`: `npm run lint && npm run build && npx prettier --check src`

## Rules

- Keep it simple: no extra features, and no defensive code for cases that can't happen.
- No automated tests. Check changes by running them, but never against the `lobby` database. Use a temporary one.
- Update the READMEs in the same PR when a change affects them.

Backend:

- Queries go in `lobby/store`, HTTP in `lobby/api`. `lobby/queue.py` runs no queries and knows nothing about HTTP.
- Never edit a migration that has been merged. Add a new file.
- Call `lock_session` before starting or ending games, or changing players who already joined, so two requests at once can't pick the same players.
- Call `notify_change` in the same transaction as every change, or the live pages won't update.
- Every endpoint that changes something needs `Admin` or `require_session_admin` from `lobby/api/auth.py`.

Frontend:

- Pages read from `useLive`. After sending a change, wait for the stream instead of updating state by hand.
- Single quotes in `.ts` and `.tsx` files.
- No inline functions in JSX: use named handlers and render helpers. No blank lines between sibling elements.
