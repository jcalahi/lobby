import { Sheet } from './Sheet';

type EndSessionSheetProps = {
  sessionName: string;
  gamesInPlay: number;
  onEndSession: () => void;
  onClose: () => void;
};

const EndSessionSheet = ({
  sessionName,
  gamesInPlay,
  onEndSession,
  onClose,
}: EndSessionSheetProps) => {
  const describeGames = () => {
    if (gamesInPlay === 1) return '1 game in play ends without a result.';
    return `${gamesInPlay} games in play end without a result.`;
  };

  return (
    <Sheet label={sessionName} title="End this session?" onClose={onClose}>
      <div className="flex flex-col gap-2">
        {gamesInPlay > 0 && <p className="font-semibold">{describeGames()}</p>}
        <p className="text-muted">
          The queue and leaderboard close for everyone. You can’t reopen the
          session.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onEndSession}
          className="h-14 cursor-pointer rounded-2xl bg-danger font-display text-lg font-bold text-surface"
        >
          End session
        </button>
        <button
          type="button"
          onClick={onClose}
          className="h-11 cursor-pointer rounded-xl text-sm font-semibold text-ink"
        >
          Keep playing
        </button>
      </div>
    </Sheet>
  );
};

export { EndSessionSheet };
