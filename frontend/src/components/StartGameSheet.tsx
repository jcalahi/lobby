import {
  BLOCKED_BY_PAIRS,
  GAME_SIZE,
  groupIntoSpots,
  type QueuedPlayer,
  type Spot,
} from '../lib/queue';
import { Sheet } from './Sheet';

type StartGameSheetProps = {
  courtNumber: number;
  /** Everyone waiting, without the players who are sitting out. */
  queue: QueuedPlayer[];
  onSitOut: (player: QueuedPlayer) => void;
  onStart: (players: QueuedPlayer[]) => void;
  onClose: () => void;
};

const StartGameSheet = ({
  courtNumber,
  queue,
  onSitOut,
  onStart,
  onClose,
}: StartGameSheetProps) => {
  const nextPlayers = queue.filter((player) => player.inNextGame);
  const canStart = nextPlayers.length === GAME_SIZE;

  const createSitOutHandler = (player: QueuedPlayer) => () => {
    onSitOut(player);
  };

  const handleStart = () => {
    onStart(nextPlayers);
  };

  // Locked partners share a row, because they sit out together.
  const renderSpot = (spot: Spot) => {
    const names = spot.map((player) => player.name).join(' & ');

    return (
      <li
        key={spot[0].id}
        className="flex min-h-14 items-center gap-3 border-t border-line pr-1 pl-4 first:border-t-0"
      >
        <span className="min-w-0 flex-1 truncate font-semibold" title={names}>
          {names}
        </span>
        <button
          type="button"
          aria-label={`Sit out ${names}`}
          onClick={createSitOutHandler(spot[0])}
          className="h-11 shrink-0 cursor-pointer rounded-xl px-3 text-sm font-semibold"
        >
          Sit out
        </button>
      </li>
    );
  };

  return (
    <Sheet
      label={`Court ${courtNumber}`}
      title="Start next game?"
      onClose={onClose}
    >
      {nextPlayers.length > 0 && (
        <ul className="overflow-hidden rounded-2xl border border-line">
          {groupIntoSpots(nextPlayers).map(renderSpot)}
        </ul>
      )}
      <p aria-live="polite" className="text-sm text-muted">
        {canStart && 'If someone sits out, the next in line takes their place.'}
        {!canStart &&
          (queue.length < GAME_SIZE
            ? 'Not enough players are waiting.'
            : BLOCKED_BY_PAIRS)}
      </p>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          disabled={!canStart}
          onClick={handleStart}
          className="h-14 rounded-2xl bg-ink font-display text-lg font-bold text-surface enabled:cursor-pointer disabled:opacity-40"
        >
          Start game
        </button>
        <button
          type="button"
          onClick={onClose}
          className="h-11 cursor-pointer rounded-xl text-sm font-semibold text-ink"
        >
          Not yet
        </button>
      </div>
    </Sheet>
  );
};

export { StartGameSheet };
