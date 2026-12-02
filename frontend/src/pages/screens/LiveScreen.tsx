import { FullscreenButton } from '../../components/FullscreenButton';
import type { Court } from '../../lib/courts';
import { formatElapsed, useElapsed } from '../../lib/elapsed';
import { getNextGamePlayers, type QueuedPlayer } from '../../lib/queue';
import {
  formatPercent,
  rankStandings,
  type Standing,
} from '../../lib/standings';
import {
  SAMPLE_COURTS,
  SAMPLE_QUEUE,
  SAMPLE_STANDINGS,
} from '../../mocks/sampleData';

/** A new game shows "Starting now" this long, so its players head to the court. */
const STARTING_NOW_MS = 2 * 60 * 1000;

const LEADERBOARD_SIZE = 5;

type LiveCourtCardProps = {
  court: Court;
};

const LiveCourtCard = ({ court }: LiveCourtCardProps) => {
  const elapsed = useElapsed(court.startedAt);
  const isStarting = elapsed < STARTING_NOW_MS;

  // A team is always the same two names, so the position is a safe key.
  const renderName = (name: string, index: number) => {
    return (
      <li key={index} className="truncate" title={name}>
        {name}
      </li>
    );
  };

  return (
    <article className="flex min-w-0 flex-col justify-between gap-6 rounded-3xl border border-tv-line bg-tv-card p-6 2xl:p-8">
      <header className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-3xl font-bold 2xl:text-5xl">
          Court {court.courtNumber}
        </h2>
        <span className="text-xl font-semibold text-tv-muted tabular-nums 2xl:text-3xl">
          {formatElapsed(elapsed)}
        </span>
      </header>
      <div className="flex flex-col gap-4 text-2xl font-semibold 2xl:text-4xl">
        <ul aria-label="Team A" className="flex flex-col gap-1">
          {court.teamA.map(renderName)}
        </ul>
        <span className="flex items-center gap-3 text-sm font-bold tracking-widest text-tv-muted 2xl:text-lg">
          <span aria-hidden="true" className="h-px flex-1 bg-tv-line" />
          VS
          <span aria-hidden="true" className="h-px flex-1 bg-tv-line" />
        </span>
        <ul aria-label="Team B" className="flex flex-col gap-1">
          {court.teamB.map(renderName)}
        </ul>
      </div>
      <p
        className={`text-base 2xl:text-2xl ${
          isStarting ? 'font-bold text-ball' : 'text-tv-muted'
        }`}
      >
        {isStarting ? 'Starting now · head to court' : 'In play'}
      </p>
    </article>
  );
};

/** Venue monitor: courts, who's up next and the leaderboard, for the whole room. */
const LiveScreen = () => {
  const courts = SAMPLE_COURTS;
  const upNext = getNextGamePlayers(SAMPLE_QUEUE);
  const leaders = rankStandings(SAMPLE_STANDINGS).slice(0, LEADERBOARD_SIZE);

  const renderCourt = (court: Court) => {
    return <LiveCourtCard key={court.courtNumber} court={court} />;
  };

  const renderUpNext = (player: QueuedPlayer, index: number) => {
    return (
      <li key={player.id} className="flex items-center gap-3 truncate">
        <span className="w-6 shrink-0 font-display font-bold text-tv/60">
          {index + 1}
        </span>
        {player.name}
      </li>
    );
  };

  const renderLeader = (standing: Standing, index: number) => {
    return (
      <li key={standing.id} className="flex items-center gap-3">
        <span
          className={`w-6 shrink-0 font-display font-bold ${
            index === 0 ? 'text-tv' : 'text-tv/60'
          }`}
        >
          {index + 1}
        </span>
        <span className="min-w-0 flex-1 truncate">{standing.name}</span>
        <span className="font-display text-xl font-bold tabular-nums 2xl:text-3xl">
          {formatPercent(standing)}
        </span>
      </li>
    );
  };

  return (
    <main className="flex h-dvh flex-col gap-7 overflow-hidden bg-tv p-10 text-surface 2xl:gap-10 2xl:p-14">
      <header className="flex flex-col gap-2">
        <p className="flex items-center gap-2 font-semibold text-tv-muted 2xl:text-2xl">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full bg-ball 2xl:size-4"
          />
          LIVE
        </p>
        <h1 className="font-display text-5xl leading-none font-bold tracking-tight 2xl:text-7xl">
          Saturday Open Play
        </h1>
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-4 gap-7 2xl:gap-10">
        <section
          aria-label="Courts"
          className="col-span-3 grid auto-rows-fr grid-cols-3 gap-5 2xl:gap-8"
        >
          {courts.map(renderCourt)}
        </section>
        <div className="flex min-h-0 flex-col gap-4 2xl:gap-6">
          <section
            aria-labelledby="up-next-heading"
            className="flex flex-col gap-2 rounded-3xl bg-ball p-6 text-tv"
          >
            <h2
              id="up-next-heading"
              className="text-sm font-bold tracking-widest text-tv/70 uppercase 2xl:text-xl"
            >
              Up next
            </h2>
            {upNext.length > 0 ? (
              <ol className="flex flex-col gap-1 text-xl font-semibold 2xl:text-3xl">
                {upNext.map(renderUpNext)}
              </ol>
            ) : (
              <p className="text-lg">No one is waiting.</p>
            )}
          </section>
          <section
            aria-labelledby="leaders-heading"
            className="flex min-h-0 flex-1 flex-col gap-2 rounded-3xl bg-ball p-6 text-tv"
          >
            <div className="flex items-baseline justify-between">
              <h2
                id="leaders-heading"
                className="text-sm font-bold tracking-widest text-tv/70 uppercase 2xl:text-xl"
              >
                Leaderboard
              </h2>
              <span className="text-sm font-semibold text-tv/70 2xl:text-xl">
                Win %
              </span>
            </div>
            {leaders.length > 0 ? (
              <ol className="flex flex-col gap-2 text-lg font-semibold 2xl:text-3xl">
                {leaders.map(renderLeader)}
              </ol>
            ) : (
              <p className="text-lg">No games finished yet.</p>
            )}
          </section>
        </div>
      </div>
      <FullscreenButton />
    </main>
  );
};

export { LiveScreen };
