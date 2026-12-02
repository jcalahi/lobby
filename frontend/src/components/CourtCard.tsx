import type { Court } from '../lib/courts';
import { formatElapsed, useElapsed } from '../lib/elapsed';

type CourtCardProps = Court & {
  /** Leave out for a read-only card (player and venue screens). */
  onEndGame?: () => void;
};

const CourtCard = ({
  courtNumber,
  teamA,
  teamB,
  startedAt,
  onEndGame,
}: CourtCardProps) => {
  const elapsed = formatElapsed(useElapsed(startedAt));

  // A team is always the same two names, so the position is a safe key.
  const renderName = (name: string, index: number) => {
    return (
      <li key={index} className="truncate" title={name}>
        {name}
      </li>
    );
  };

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <header className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-bold">Court {courtNumber}</h3>
        <span className="flex items-center gap-1.5 text-sm font-semibold text-court">
          <span aria-hidden="true" className="size-2 rounded-full bg-court" />
          Playing · <span className="tabular-nums">{elapsed}</span>
        </span>
      </header>
      <div className="flex items-center gap-2 font-semibold">
        <ul aria-label="Team A" className="flex min-w-0 flex-1 flex-col">
          {teamA.map(renderName)}
        </ul>
        <span className="shrink-0 text-xs font-bold text-muted">VS</span>
        <ul
          aria-label="Team B"
          className="flex min-w-0 flex-1 flex-col text-right"
        >
          {teamB.map(renderName)}
        </ul>
      </div>
      {onEndGame && (
        <button
          type="button"
          onClick={onEndGame}
          className="h-11 rounded-xl border border-ink bg-surface text-sm font-semibold text-ink"
        >
          End game
        </button>
      )}
    </article>
  );
};

export { CourtCard };
