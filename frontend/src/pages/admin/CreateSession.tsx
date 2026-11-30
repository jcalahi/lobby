import { useId, useState, type ChangeEvent, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';

const MIN_COURTS = 1;
const MAX_COURTS = 12;
const PLAYERS_PER_GAME = 4;

type Player = {
  id: string;
  name: string;
};

/** e.g. "1 of 2 courts can start · 4 playing, 2 waiting" */
const describeFirstRound = (courts: number, playerCount: number) => {
  if (playerCount < PLAYERS_PER_GAME) {
    return `Add at least ${PLAYERS_PER_GAME} players to start a game.`;
  }

  const games = Math.min(courts, Math.floor(playerCount / PLAYERS_PER_GAME));
  const playing = games * PLAYERS_PER_GAME;
  const waiting = playerCount - playing;
  const courtLabel = courts === 1 ? 'court' : 'courts';

  return `${games} of ${courts} ${courtLabel} can start · ${playing} playing, ${waiting} waiting`;
};

const CreateSession = () => {
  const [sessionName, setSessionName] = useState('');
  const [courts, setCourts] = useState(1);
  const [playerName, setPlayerName] = useState('');
  const [players, setPlayers] = useState<Player[]>([]);

  const sessionNameId = useId();
  const courtsLabelId = useId();
  const playerNameId = useId();

  const navigate = useNavigate();

  const handleSessionNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSessionName(e.target.value);
  };

  const handleRemoveCourt = () => {
    setCourts((count) => Math.max(MIN_COURTS, count - 1));
  };

  const handleAddCourt = () => {
    setCourts((count) => Math.min(MAX_COURTS, count + 1));
  };

  const handlePlayerNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    setPlayerName(e.target.value);
  };

  const handleAddPlayer = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const name = playerName.trim();
    if (!name) return;

    setPlayers((current) => [...current, { id: crypto.randomUUID(), name }]);
    setPlayerName('');
  };

  const createRemovePlayerHandler = (id: string) => () => {
    setPlayers((current) => current.filter((player) => player.id !== id));
  };

  const renderPlayer = (player: Player) => {
    return (
      <li
        key={player.id}
        className="flex h-8 max-w-full items-center gap-0.5 rounded-full border border-line bg-surface pr-0.5 pl-3 text-sm font-medium"
      >
        <span className="min-w-0 truncate" title={player.name}>
          {player.name}
        </span>
        <button
          type="button"
          aria-label={`Remove ${player.name}`}
          onClick={createRemovePlayerHandler(player.id)}
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted cursor-pointer"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </li>
    );
  };

  const handleCreateSession = () => {
    // TODO: validate, then send sessionName, courts and players to the API
    navigate('/admin/session');
  };

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-6 md:py-12 lg:max-w-5xl">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-bold lg:text-4xl">Lobby</h1>
      </header>
      {/* Phone and tablet: one white card. Desktop: 5-column grid with two cards. */}
      <div className="grid grid-cols-1 gap-5 rounded-3xl border border-line bg-surface p-5 md:p-8 lg:grid-cols-5 lg:grid-rows-[auto_1fr] lg:gap-x-6 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
        {/* Settings: left card on desktop */}
        <section
          aria-label="Session settings"
          className="flex flex-col gap-5 lg:col-span-2 lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:p-6"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={sessionNameId} className="text-sm font-semibold">
              Session name
            </label>
            <input
              className="h-12 rounded-xl border border-field bg-surface px-3.5 text-base font-medium text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none"
              type="text"
              value={sessionName}
              placeholder="Give this session a name"
              id={sessionNameId}
              onChange={handleSessionNameChange}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span id={courtsLabelId} className="text-sm font-semibold">
              Courts
            </span>
            <div
              role="group"
              aria-labelledby={courtsLabelId}
              className="flex h-12 items-center justify-between rounded-xl border border-field bg-surface px-0.5"
            >
              <button
                type="button"
                aria-label="Remove a court"
                disabled={courts <= MIN_COURTS}
                onClick={handleRemoveCourt}
                className="size-11 rounded-lg text-2xl text-ink disabled:text-field enabled:cursor-pointer"
              >
                −
              </button>
              <output
                aria-live="polite"
                className="font-display text-xl font-bold"
              >
                {courts}
              </output>
              <button
                type="button"
                aria-label="Add a court"
                disabled={courts >= MAX_COURTS}
                onClick={handleAddCourt}
                className="size-11 rounded-lg text-2xl text-ink disabled:text-field enabled:cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </section>
        {/* Players: right card on desktop, spanning both rows */}
        <section
          aria-label="Players"
          className="flex flex-col gap-2 lg:col-span-3 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:min-h-96 lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:p-6"
        >
          <div className="flex items-baseline justify-between">
            <label htmlFor={playerNameId} className="text-sm font-semibold">
              Players
            </label>
            <span className="text-sm text-muted">{players.length} added</span>
          </div>
          <form onSubmit={handleAddPlayer} className="flex gap-2">
            <input
              className="h-12 min-w-0 flex-1 rounded-xl border border-field bg-surface px-3.5 text-base text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none"
              type="text"
              value={playerName}
              placeholder="Add a player name"
              id={playerNameId}
              onChange={handlePlayerNameChange}
            />
            <button
              type="submit"
              aria-label="Add player"
              disabled={!playerName.trim()}
              className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-ink text-surface disabled:opacity-40 enabled:cursor-pointer"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          </form>
          {players.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {players.map(renderPlayer)}
            </ul>
          )}
        </section>
        {/* Summary + button: last on phone/tablet, under the settings card on desktop */}
        <div className="flex flex-col gap-3 lg:col-span-2 lg:col-start-1 lg:row-start-2 lg:self-start">
          <p aria-live="polite" className="text-sm text-muted">
            {describeFirstRound(courts, players.length)}
          </p>
          <button
            type="button"
            onClick={handleCreateSession}
            className="h-14 w-full rounded-2xl bg-ball font-display text-lg font-bold text-ink cursor-pointer"
          >
            Create session
          </button>
        </div>
      </div>
    </main>
  );
};

export { CreateSession };
