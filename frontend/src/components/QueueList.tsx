import { useEffect, useState } from 'react';

type QueuedPlayer = {
  id: string;
  name: string;
  gamesPlayed: number;
  /** When the player joined (or rejoined) the queue. */
  queuedAt: string | Date;
};

type QueueListProps = {
  players: QueuedPlayer[];
  onOpenOptions: (playerId: string) => void;
};

/** The first four in line are highlighted as the next game. */
const NEXT_GAME_SIZE = 4;
const MINUTE = 60 * 1000;

const formatWait = (ms: number) => {
  const minutes = Math.floor(ms / MINUTE);
  return minutes < 1 ? 'just now' : `${minutes} min`;
};

const formatGames = (count: number) => (count === 1 ? '1 game' : `${count} games`);

/** Current time, refreshed every 30 seconds — enough for "waiting N min". */
const useNow = () => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30 * 1000);
    return () => clearInterval(timer);
  }, []);

  return now;
};

const QueueList = ({ players, onOpenOptions }: QueueListProps) => {
  const now = useNow();

  const createOptionsHandler = (playerId: string) => () => {
    onOpenOptions(playerId);
  };

  const renderPlayer = (player: QueuedPlayer, index: number) => {
    const isNextGame = index < NEXT_GAME_SIZE;
    const waited = now - new Date(player.queuedAt).getTime();

    return (
      <li
        key={player.id}
        className={`flex items-center gap-3 border-t border-line py-1.5 pr-1 pl-4 first:border-t-0 ${
          isNextGame ? 'bg-highlight' : 'bg-surface'
        }`}
      >
        <span className="w-6 shrink-0 font-display font-bold text-muted tabular-nums">
          {index + 1}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold" title={player.name}>
            {player.name}
          </span>
          <span className="text-xs text-muted">
            {formatGames(player.gamesPlayed)} · waiting {formatWait(waited)}
          </span>
        </div>
        <button
          type="button"
          aria-label={`Options for ${player.name}`}
          onClick={createOptionsHandler(player.id)}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="5" r="1" />
            <circle cx="12" cy="12" r="1" />
            <circle cx="12" cy="19" r="1" />
          </svg>
        </button>
      </li>
    );
  };

  if (players.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-field p-4 text-center text-sm text-muted">
        No one is waiting.
      </p>
    );
  }

  return (
    <ol className="overflow-hidden rounded-2xl border border-line">
      {players.map(renderPlayer)}
    </ol>
  );
};

export { QueueList };
export type { QueuedPlayer };
