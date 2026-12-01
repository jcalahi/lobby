import { useState } from 'react';
import { CourtCard, type Team } from '../../components/CourtCard';
import { EndGameSheet, type Winner } from '../../components/EndGameSheet';
import { PlayerOptionsSheet } from '../../components/PlayerOptionsSheet';
import { QueueList, type QueuedPlayer } from '../../components/QueueList';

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

// Sofia and Eli are a locked pair: they share spot 4, so Tom fills the next game.
const SAMPLE_QUEUE: QueuedPlayer[] = [
  { id: 'p1', name: 'Jess L.', gamesPlayed: 2, queuedAt: minutesAgo(9) },
  { id: 'p2', name: 'Kate W.', gamesPlayed: 2, queuedAt: minutesAgo(9) },
  { id: 'p3', name: 'Raj N.', gamesPlayed: 3, queuedAt: minutesAgo(6) },
  { id: 'p4', name: 'Sofia D.', gamesPlayed: 3, queuedAt: minutesAgo(6), partnerId: 'p5' },
  { id: 'p5', name: 'Eli F.', gamesPlayed: 3, queuedAt: minutesAgo(6), partnerId: 'p4' },
  { id: 'p6', name: 'Tom B.', gamesPlayed: 3, queuedAt: minutesAgo(2) },
  { id: 'p7', name: 'Grace C.', gamesPlayed: 4, queuedAt: minutesAgo(1) },
  { id: 'p8', name: 'Noah V.', gamesPlayed: 4, queuedAt: minutesAgo(0) },
];

const RunSession = () => {
  const courts = SAMPLE_COURTS;
  const queue = SAMPLE_QUEUE;
  const playersOnCourt = courts.length * 4;

  // The court whose End game sheet is open, or null when it's closed.
  const [endingCourt, setEndingCourt] = useState<Court | null>(null);

  // The queued player whose options sheet is open, or null when it's closed.
  const [optionsPlayer, setOptionsPlayer] = useState<QueuedPlayer | null>(null);

  const optionsPartner = queue.find((player) => player.id === optionsPlayer?.partnerId);
  const partnerChoices = queue.filter(
    (player) => player.id !== optionsPlayer?.id && !player.partnerId,
  );

  const handleOpenPlayerOptions = (player: QueuedPlayer) => {
    setOptionsPlayer(player);
  };

  const handleClosePlayerOptions = () => {
    setOptionsPlayer(null);
  };

  const handleMoveToFront = () => {
    // TODO: send to the API
    console.log('Move to front', optionsPlayer?.name);
    setOptionsPlayer(null);
  };

  const handleSitOut = () => {
    // TODO: send to the API
    console.log('Sit out', optionsPlayer?.name);
    setOptionsPlayer(null);
  };

  const handleLockPartner = (partnerId: string) => {
    // TODO: send to the API
    console.log('Lock', optionsPlayer?.name, 'with', partnerId);
    setOptionsPlayer(null);
  };

  const handleUnlockPartner = () => {
    // TODO: send to the API
    console.log('Unlock', optionsPlayer?.name);
    setOptionsPlayer(null);
  };

  const handleRemovePlayer = () => {
    // TODO: send to the API
    console.log('Left the session', optionsPlayer?.name);
    setOptionsPlayer(null);
  };

  const createEndGameHandler = (court: Court) => () => {
    setEndingCourt(court);
  };

  const handleCloseSheet = () => {
    setEndingCourt(null);
  };

  const handleSaveResult = (winner: Winner) => {
    // TODO: send the result to the API
    console.log('Court', endingCourt?.courtNumber, 'won by team', winner);
    setEndingCourt(null);
  };

  const handleEndWithoutResult = () => {
    // TODO: tell the API the game ended with no result
    console.log('Court', endingCourt?.courtNumber, 'ended without a result');
    setEndingCourt(null);
  };

  const renderCourt = (court: Court) => {
    return (
      <CourtCard
        key={court.courtNumber}
        courtNumber={court.courtNumber}
        teamA={court.teamA}
        teamB={court.teamB}
        startedAt={court.startedAt}
        onEndGame={createEndGameHandler(court)}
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
          {courts.length} courts · {playersOnCourt} playing · {queue.length}{' '}
          waiting
        </p>
      </header>
      {/* Phone/tablet: courts then queue. Desktop: courts (2/3) beside queue (1/3). */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section
          aria-labelledby="courts-heading"
          className="flex flex-col gap-3 lg:col-span-2"
        >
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
        <section
          aria-labelledby="queue-heading"
          className="flex flex-col gap-3"
        >
          <div className="flex items-baseline justify-between">
            <h2
              id="queue-heading"
              className="text-xs font-bold tracking-wider text-muted uppercase"
            >
              Queue · {queue.length}
            </h2>
            <span className="text-sm text-muted">Fair rotation</span>
          </div>
          <QueueList players={queue} onOpenOptions={handleOpenPlayerOptions} />
        </section>
      </div>
      {endingCourt && (
        <EndGameSheet
          courtNumber={endingCourt.courtNumber}
          teamA={endingCourt.teamA}
          teamB={endingCourt.teamB}
          onSave={handleSaveResult}
          onEndWithoutResult={handleEndWithoutResult}
          onClose={handleCloseSheet}
        />
      )}
      {optionsPlayer && (
        <PlayerOptionsSheet
          player={optionsPlayer}
          partner={optionsPartner}
          partnerChoices={partnerChoices}
          onMoveToFront={handleMoveToFront}
          onSitOut={handleSitOut}
          onLockPartner={handleLockPartner}
          onUnlockPartner={handleUnlockPartner}
          onRemove={handleRemovePlayer}
          onClose={handleClosePlayerOptions}
        />
      )}
    </main>
  );
};

export { RunSession };
