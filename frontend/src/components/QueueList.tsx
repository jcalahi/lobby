import { useEffect, useState } from 'react';

type QueuedPlayer = {
  id: string;
  name: string;
  gamesPlayed: number;
  /** When the player joined (or rejoined) the queue. */
  queuedAt: string | Date;
  /** Set on both players of a locked pair. */
  partnerId?: string;
};

type QueueListProps = {
  players: QueuedPlayer[];
  /** Leave out for a read-only list (player and venue screens). */
  onOpenOptions?: (player: QueuedPlayer) => void;
};

/** A place in line: one player, or a locked pair. */
type Spot = QueuedPlayer[];

const NEXT_GAME_SIZE = 4;
const MINUTE = 60 * 1000;

const formatWait = (ms: number) => {
  const minutes = Math.floor(ms / MINUTE);
  return minutes < 1 ? 'just now' : `${minutes} min`;
};

const formatGames = (count: number) =>
  count === 1 ? '1 game' : `${count} games`;

/** Puts locked partners together so each pair takes one spot in line. */
const groupIntoSpots = (players: QueuedPlayer[]) => {
  const spots: Spot[] = [];
  const placed = new Set<string>();

  for (const player of players) {
    if (placed.has(player.id)) continue;

    const partner = players.find((other) => other.id === player.partnerId);
    const spot = partner ? [player, partner] : [player];

    spot.forEach((member) => placed.add(member.id));
    spots.push(spot);
  }

  return spots;
};

/**
 * Which spots fill the next game, front to back.
 * A pair that doesn't fit is skipped and keeps its place for the game after.
 */
const markNextGame = (spots: Spot[]) => {
  let openPlaces = NEXT_GAME_SIZE;

  return spots.map((spot) => {
    const fits = spot.length <= openPlaces;
    if (fits) openPlaces -= spot.length;
    return fits;
  });
};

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
  const spots = groupIntoSpots(players);
  const isNextGame = markNextGame(spots);

  const createOptionsHandler = (player: QueuedPlayer) => () => {
    onOpenOptions?.(player);
  };

  const renderOptionsButton = (player: QueuedPlayer) => {
    return (
      <button
        type="button"
        aria-label={`Options for ${player.name}`}
        onClick={createOptionsHandler(player)}
        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted"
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
    );
  };

  const renderPlayer = (player: QueuedPlayer) => {
    const waited = now - new Date(player.queuedAt).getTime();

    return (
      <div key={player.id} className="flex min-h-11 items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold" title={player.name}>
            {player.name}
          </span>
          <span className="text-xs text-muted">
            {formatGames(player.gamesPlayed)} · waiting {formatWait(waited)}
          </span>
        </div>
        {onOpenOptions && renderOptionsButton(player)}
      </div>
    );
  };

  const renderSpot = (spot: Spot, index: number) => {
    const isPair = spot.length === 2;

    return (
      <li
        key={spot[0].id}
        className={`flex gap-3 border-t border-line py-1.5 pl-4 first:border-t-0 ${
          onOpenOptions ? 'pr-1' : 'pr-4'
        } ${isNextGame[index] ? 'bg-highlight' : 'bg-surface'}`}
      >
        <div className="flex w-6 shrink-0 flex-col">
          <span className="flex h-11 items-center font-display font-bold text-muted tabular-nums">
            {index + 1}
          </span>
          {isPair && (
            <span className="flex h-11 items-center text-muted">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                role="img"
                aria-label="Locked pair"
              >
                <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
                <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
              </svg>
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          {spot.map(renderPlayer)}
        </div>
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
      {spots.map(renderSpot)}
    </ol>
  );
};

export { QueueList };
export type { QueuedPlayer };
