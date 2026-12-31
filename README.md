# Lobby

Lobby runs open-play sessions for doubles games on shared courts. An admin sets up a session with courts and players, and Lobby keeps a fair queue, tracks who is on which court, and records results. Players and the room can see everything live on their phones and on venue screens.

> **Status:** early development. You can run a whole session, and every page updates live. Only a signed-in admin can change the session, except in the online demo, which is open to everyone. Several venues can run sessions at the same time, each under its own URL. It's hosted on Render.

## Features

- **Session setup:** name the session, pick 1–12 courts, add players and lock pairs. Lobby shows how many courts can start right away.
- **Run the session:** see every court with its teams and a running game timer. End a game, pick the winning team and send everyone back into the queue. The court stays open until you start its next game, so you can check who's next and sit players out first. Add courts as more players arrive. If locked pairs stop the next game from starting, the page says why.
- **Fair queue:** players wait in the order they joined. The next four players are up for the next open court.
  - **Locked pairs:** two players can lock together so they always play as partners. A pair takes one place in line. If a pair doesn't fit in the next game, it keeps its place for the game after. You can't create a session if its pairs leave no game to start.
  - **Player options:** move a player to the front, sit them out, lock or unlock a partner, or mark that they left.
- **Leaderboard:** standings ranked by win rate, then games played, then name.
- **Player dashboard:** a read-only view that players open by scanning a QR code.
- **Venue screens:** full-screen pages that the admin opens in their own windows and drags to an external monitor. They also work on phones, where they stack and scroll:
  - **QR screen:** a large QR code that links to the player dashboard.
  - **Live screen:** courts, who's up next and the leaderboard for the whole room.

## Tech stack

Frontend:

- [React 19](https://react.dev) with TypeScript
- [Vite](https://vite.dev) for the dev server and builds
- [React Router](https://reactrouter.com) for routing
- [Tailwind CSS v4](https://tailwindcss.com) for styling
- [qrcode.react](https://github.com/zpao/qrcode.react) for the QR screen
- [Oxlint](https://oxc.rs) for linting and [Prettier](https://prettier.io) for formatting

Backend: Python with [FastAPI](https://fastapi.tiangolo.com) and PostgreSQL. See the [backend README](backend/README.md) for the full stack, how to run it and how to put it online.

## Getting started

Set up and start the backend first: see the [backend README](backend/README.md). The frontend expects it on port 8080, with at least one venue.

For the frontend, you need a current LTS release of [Node.js](https://nodejs.org) and npm.

```bash
cd frontend
npm install
npm run dev
```

Then open the URL that Vite prints, usually <http://localhost:5173>.

### Scripts

Run these from the `frontend` folder.

| Command           | What it does                                  |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Starts the dev server with hot reload.        |
| `npm run build`   | Type-checks, then builds to `frontend/dist`.  |
| `npm run preview` | Serves the production build locally.          |
| `npm run lint`    | Lints the code with Oxlint.                   |

## Routes

Every page belongs to a venue, named by its slug. For example, Riverside's admin page is `/riverside/admin`. If no venue has that slug, the page says so.

| Path | Who it's for | What it shows |
| ---- | ------------ | ------------- |
| `/` | — | Redirects to `/riverside/admin`. |
| `/:venueSlug/admin` | Admin | Create a session: name, courts and players. Asks for the venue's password first, except in the demo. |
| `/:venueSlug/admin/session` | Admin | Run the session: courts, queue and game results. |
| `/:venueSlug` | Players | Read-only dashboard: courts, queue and standings. |
| `/:venueSlug/screen/qr` | Venue screen | A QR code that opens the player dashboard. |
| `/:venueSlug/screen/live` | Venue screen | Live courts, who's up next and the leaderboard. |

## Project structure

```
render.yaml              Hosting setup for Render
backend/                 FastAPI app and SQL migrations
frontend/
├── public/              Static assets (favicon)
└── src/
    ├── components/      Shared UI: CourtCard, QueueList, Leaderboard, AddPlayerForm, PlayerChips, sheets, LinkIcon, FullscreenButton
    ├── lib/             Domain logic, types and API access
    │   ├── api.ts         Sends changes to the backend
    │   ├── courts.ts      Court and team types
    │   ├── elapsed.ts     Game timer hook and mm:ss formatting
    │   ├── live.ts        The running session, updated live from the stream
    │   ├── queue.ts       Queue types and locked pairs
    │   ├── standings.ts   Win rates and leaderboard ranking
    │   └── venue.ts       The venue in the URL
    ├── pages/            RequireVenue, plus:
    │   ├── admin/         RequireSignIn, CreateSession, RunSession
    │   ├── player/        PlayerDashboard
    │   └── screens/       QrScreen, LiveScreen
    ├── App.tsx          Routes
    └── main.tsx         Entry point
```

## Contributing

- Use 2-space indentation and single quotes in `.ts` and `.tsx` files. Run `npx prettier --write src` from `frontend` to format.
- Run `npm run lint` and `npm run build` before you commit.
- Write commit messages in the [Conventional Commits](https://www.conventionalcommits.org) style, for example `feat: add QR screen`.
