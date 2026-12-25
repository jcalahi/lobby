import { useState } from 'react';
import { CourtCard } from '../../components/CourtCard';
import { Leaderboard } from '../../components/Leaderboard';
import { QueueList } from '../../components/QueueList';
import type { Court } from '../../lib/courts';
import { describeNoSession, useLive } from '../../lib/live';
import { getWaiting } from '../../lib/queue';

type View = 'courts' | 'leaderboard';

const tabClassName = (isActive: boolean) =>
  `h-10 cursor-pointer rounded-lg text-sm ${
    isActive ? 'bg-surface font-bold shadow-sm' : 'font-semibold'
  }`;

/** What players see after scanning the venue QR code. Read-only. */
const PlayerDashboard = () => {
  const live = useLive();
  const [view, setView] = useState<View>('courts');

  const handleShowCourts = () => {
    setView('courts');
  };

  const handleShowLeaderboard = () => {
    setView('leaderboard');
  };

  if (!live) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6 text-center text-muted">
        <p>{describeNoSession(live)}</p>
      </main>
    );
  }

  const { session, courts, standings } = live;
  const queue = getWaiting(live.queue);

  const renderCourt = (court: Court) => {
    return <CourtCard key={court.courtNumber} {...court} />;
  };

  const renderCourtsAndQueue = () => {
    return (
      // Phone/tablet: courts then queue. Desktop: courts (2/3) beside queue (1/3).
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section
          aria-labelledby="courts-heading"
          className="flex flex-col gap-3 lg:col-span-2"
        >
          <h2
            id="courts-heading"
            className="text-xs font-bold tracking-wider text-muted uppercase"
          >
            On court
          </h2>
          {courts.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {courts.map(renderCourt)}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-field p-4 text-center text-sm text-muted">
              No games in play right now.
            </p>
          )}
        </section>
        <section
          aria-labelledby="queue-heading"
          className="flex flex-col gap-3"
        >
          <h2
            id="queue-heading"
            className="text-xs font-bold tracking-wider text-muted uppercase"
          >
            Queue · {queue.length} waiting
          </h2>
          <QueueList players={queue} />
          <p className="text-xs text-muted">
            Highlighted players are in the next game.
          </p>
        </section>
      </div>
    );
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-5 px-4 py-5 md:py-12 lg:max-w-5xl">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="truncate font-display text-xl font-bold lg:text-3xl">
            {session.name}
          </h1>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <span aria-hidden="true" className="size-2 rounded-full bg-court" />
            Live
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-field px-2.5 py-1.5 text-xs font-semibold text-muted">
          View only
        </span>
      </header>
      <nav
        aria-label="Views"
        className="grid grid-cols-2 gap-1 rounded-xl bg-line p-1 lg:max-w-sm"
      >
        <button
          type="button"
          aria-pressed={view === 'courts'}
          onClick={handleShowCourts}
          className={tabClassName(view === 'courts')}
        >
          Courts &amp; queue
        </button>
        <button
          type="button"
          aria-pressed={view === 'leaderboard'}
          onClick={handleShowLeaderboard}
          className={tabClassName(view === 'leaderboard')}
        >
          Leaderboard
        </button>
      </nav>
      {view === 'courts' ? (
        renderCourtsAndQueue()
      ) : (
        <Leaderboard standings={standings} />
      )}
      <p className="mt-auto text-center text-sm text-muted">
        Only the organizer can change courts and the queue.
      </p>
    </main>
  );
};

export { PlayerDashboard };
