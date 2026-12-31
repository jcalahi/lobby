type OpenCourtCardProps = {
  courtNumber: number;
  canStart: boolean;
  onStartGame: () => void;
};

/** A court without a game, on the admin page. */
const OpenCourtCard = ({
  courtNumber,
  canStart,
  onStartGame,
}: OpenCourtCardProps) => {
  return (
    <article className="flex flex-col justify-between gap-3 rounded-2xl border border-dashed border-field p-4">
      <header className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-bold">Court {courtNumber}</h3>
        <span className="text-sm font-semibold text-muted">Open</span>
      </header>
      {canStart ? (
        <button
          type="button"
          onClick={onStartGame}
          className="h-11 cursor-pointer rounded-xl bg-ball text-sm font-bold"
        >
          Start next game
        </button>
      ) : (
        <p className="flex h-11 items-center text-sm text-muted">
          Waiting for players
        </p>
      )}
    </article>
  );
};

export { OpenCourtCard };
