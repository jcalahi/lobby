import { useEffect, useState } from 'react';

type Team = [string, string];

type Court = {
  courtNumber: number;
  teamA: Team;
  teamB: Team;
  /** When the game started, e.g. an ISO string from the API. */
  startedAt: string | Date;
};

type CourtCardProps = {
  courtNumber: number;
  teamA: Team;
  teamB: Team;
  /** When the game started, e.g. an ISO string from the API. */
  startedAt: string | Date;
  /** Leave out for a read-only card (player and venue screens). */
  onEndGame?: () => void;
};

/** Formats a duration in ms as mm:ss, or h:mm:ss once it passes an hour. */
const formatElapsed = (ms: number) => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
};

/** Time since `startedAt`, formatted. Re-renders every second so it ticks. */
const useElapsed = (startedAt: string | Date) => {
  const [now, setNow] = useState(() => Date.now());

  const start = new Date(startedAt).getTime();

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return formatElapsed(now - start);
};

const CourtCard = ({
  courtNumber,
  teamA,
  teamB,
  startedAt,
  onEndGame,
}: CourtCardProps) => {
  const elapsed = useElapsed(startedAt);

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
export type { Court, Team };
