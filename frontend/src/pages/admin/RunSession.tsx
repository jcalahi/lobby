import { CourtCard, type Team } from '../../components/CourtCard';

type Court = {
  courtNumber: number;
  teamA: Team;
  teamB: Team;
  startedAt: Date;
};

// TODO: replace with data from the API / SSE stream
const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60 * 1000);

const SAMPLE_COURTS: Court[] = [
  {
    courtNumber: 1,
    teamA: ['Maya R.', 'Ben T.'],
    teamB: ['Priya S.', 'Dan K.'],
    startedAt: minutesAgo(12),
  },
  {
    courtNumber: 2,
    teamA: ['Leo M.', 'Ana G.'],
    teamB: ['Chris P.', 'Omar H.'],
    startedAt: minutesAgo(4),
  },
];

const RunSession = () => {
  const courts = SAMPLE_COURTS;

  const handleEndGame = (courtNumber: number) => {
    // TODO: open the End game sheet for this court
    console.log('End game on court', courtNumber);
  };

  const createEndGameHandler = (courtNumber: number) => () => {
    handleEndGame(courtNumber);
  };

  const renderCourt = (court: Court) => {
    return (
      <CourtCard
        key={court.courtNumber}
        courtNumber={court.courtNumber}
        teamA={court.teamA}
        teamB={court.teamB}
        startedAt={court.startedAt}
        onEndGame={createEndGameHandler(court.courtNumber)}
      />
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-6 md:py-12 lg:max-w-5xl">
      <header className="flex flex-col gap-1">
        <p className="font-display text-lg font-bold">Lobby</p>
        <h1 className="font-display text-3xl font-bold lg:text-4xl">
          Saturday Open Play
        </h1>
        <p className="text-sm text-muted">
          {courts.length} courts · 8 players on court
        </p>
      </header>
      <section aria-labelledby="courts-heading" className="flex flex-col gap-3">
        <h2
          id="courts-heading"
          className="text-xs font-bold tracking-wider text-muted uppercase"
        >
          Courts
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {courts.map(renderCourt)}
        </div>
      </section>
    </main>
  );
};

export { RunSession };
