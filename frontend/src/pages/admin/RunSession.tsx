import { useState } from 'react';
import { CourtCard, type Court } from '../../components/CourtCard';
import { EndGameSheet, type Winner } from '../../components/EndGameSheet';
import { PlayerOptionsSheet } from '../../components/PlayerOptionsSheet';
import { QueueList, type QueuedPlayer } from '../../components/QueueList';
import { SAMPLE_COURTS, SAMPLE_QUEUE } from '../../sampleData';

/**
 * Opens a venue screen in its own window, so the admin can drag it to an external monitor.
 * The window name means clicking again brings back the same window instead of opening another.
 */
const openScreenWindow = (path: string, windowName: string) => {
  const screenWindow = window.open(path, windowName, 'popup');
  screenWindow?.focus();
};

const RunSession = () => {
  const courts = SAMPLE_COURTS;
  const queue = SAMPLE_QUEUE;
  const playersOnCourt = courts.length * 4;

  // The court whose End game sheet is open, or null when it's closed.
  const [endingCourt, setEndingCourt] = useState<Court | null>(null);

  // The queued player whose options sheet is open, or null when it's closed.
  const [optionsPlayer, setOptionsPlayer] = useState<QueuedPlayer | null>(null);

  const optionsPartner = queue.find(
    (player) => player.id === optionsPlayer?.partnerId,
  );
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

  const handleOpenQrScreen = () => {
    openScreenWindow('/screen/qr', 'lobby-qr-screen');
  };

  const handleOpenLiveScreen = () => {
    openScreenWindow('/screen/live', 'lobby-live-screen');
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
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-4 py-3 lg:max-w-5xl">
          <div className="flex min-w-0 flex-col">
            <h1 className="truncate font-display text-xl font-bold lg:text-2xl">
              Saturday Open Play
            </h1>
            <p className="text-sm text-muted">
              {courts.length} courts · {playersOnCourt} playing · {queue.length}{' '}
              waiting
            </p>
          </div>
          {/* Opens the venue screens in their own windows. Icons only on small screens. */}
          <div className="flex shrink-0 items-center gap-2">
            <span className="mr-1 hidden text-sm font-semibold text-muted lg:inline">
              Open on a monitor
            </span>
            <button
              type="button"
              aria-label="QR screen"
              onClick={handleOpenQrScreen}
              className="flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-ink bg-surface font-semibold md:px-4"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
                <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h1M20 14h1" />
              </svg>
              <span className="hidden md:inline">QR screen</span>
            </button>
            <button
              type="button"
              aria-label="Live screen"
              onClick={handleOpenLiveScreen}
              className="flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-ink font-semibold text-surface md:px-4"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="4" width="20" height="13" rx="2" />
                <path d="M8 21h8M12 17v4" />
              </svg>
              <span className="hidden md:inline">Live screen</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-6 md:py-8 lg:max-w-5xl">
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
            <QueueList
              players={queue}
              onOpenOptions={handleOpenPlayerOptions}
            />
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
    </>
  );
};

export { RunSession };
