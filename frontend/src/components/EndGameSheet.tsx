import { useEffect, useRef, useState } from 'react';
import type { Team } from '../lib/courts';

type Winner = 'A' | 'B';

type EndGameSheetProps = {
  courtNumber: number;
  teamA: Team;
  teamB: Team;
  onSave: (winner: Winner) => void;
  onEndWithoutResult: () => void;
  onClose: () => void;
};

type TeamOption = {
  id: Winner;
  label: string;
  names: Team;
};

const EndGameSheet = ({
  courtNumber,
  teamA,
  teamB,
  onSave,
  onEndWithoutResult,
  onClose,
}: EndGameSheetProps) => {
  const [winner, setWinner] = useState<Winner | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Open as a modal when the sheet is shown: adds the backdrop, traps focus and closes on Esc.
  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const teams: TeamOption[] = [
    { id: 'A', label: 'Team A', names: teamA },
    { id: 'B', label: 'Team B', names: teamB },
  ];

  const createWinnerHandler = (id: Winner) => () => {
    setWinner(id);
  };

  const handleSave = () => {
    if (winner) onSave(winner);
  };

  const renderTeamOption = (team: TeamOption) => {
    return (
      <label
        key={team.id}
        className="group flex cursor-pointer items-center gap-4 rounded-2xl border border-field p-4 has-checked:border-ink has-checked:bg-ball"
      >
        <input
          type="radio"
          name="winner"
          checked={winner === team.id}
          onChange={createWinnerHandler(team.id)}
          className="sr-only"
        />
        <span
          aria-hidden="true"
          className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-field text-ball group-has-checked:border-ink group-has-checked:bg-ink"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="hidden group-has-checked:block"
          >
            <path d="M5 12l5 5 9-10" />
          </svg>
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-xs font-bold tracking-wider text-muted uppercase group-has-checked:text-ink">
            {team.label}
          </span>
          <span className="truncate text-lg font-bold">
            {team.names.join(' & ')}
          </span>
        </span>
      </label>
    );
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="end-game-heading"
      className="mx-0 mt-auto mb-0 w-full max-w-none rounded-t-3xl bg-surface p-5 pb-7 text-ink backdrop:bg-ink/50 md:m-auto md:max-w-md md:rounded-3xl"
    >
      <div className="flex flex-col gap-5">
        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold text-muted">Court {courtNumber}</p>
            <h2 id="end-game-heading" className="font-display text-2xl font-bold">
              Who won?
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex size-11 cursor-pointer items-center justify-center rounded-xl text-ink"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        <fieldset className="flex flex-col gap-3">
          <legend className="sr-only">Winning team</legend>
          {teams.map(renderTeamOption)}
        </fieldset>
        <p className="text-sm text-muted">
          All 4 players go back to the queue.
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={!winner}
            onClick={handleSave}
            className="h-14 rounded-2xl bg-ink font-display text-lg font-bold text-surface enabled:cursor-pointer disabled:opacity-40"
          >
            Save result &amp; end game
          </button>
          <button
            type="button"
            onClick={onEndWithoutResult}
            className="h-11 cursor-pointer rounded-xl text-sm font-semibold text-ink"
          >
            End without a result
          </button>
        </div>
      </div>
    </dialog>
  );
};

export { EndGameSheet };
export type { Winner };
