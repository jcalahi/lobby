import { useId, useState } from 'react';
import { Navigate } from 'react-router';
import { AddCourtSheet } from '../../components/AddCourtSheet';
import { AddPlayerForm } from '../../components/AddPlayerForm';
import { CourtCard } from '../../components/CourtCard';
import { EndGameSheet, type Winner } from '../../components/EndGameSheet';
import { EndSessionSheet } from '../../components/EndSessionSheet';
import { OpenCourtCard } from '../../components/OpenCourtCard';
import { PlayerOptionsSheet } from '../../components/PlayerOptionsSheet';
import { QueueList } from '../../components/QueueList';
import { StartGameSheet } from '../../components/StartGameSheet';
import { send } from '../../lib/api';
import { MAX_COURTS, type Court } from '../../lib/courts';
import { useLive } from '../../lib/live';
import {
  BLOCKED_BY_PAIRS,
  GAME_SIZE,
  type QueuedPlayer,
} from '../../lib/queue';
import { useVenueSlug } from '../../lib/venue';

/**
 * Opens a venue screen in its own window, so the admin can drag it to an external monitor.
 * The window name means clicking again brings back the same window instead of opening another.
 */
const openScreenWindow = (path: string, windowName: string) => {
  const screenWindow = window.open(path, windowName, 'popup');
  screenWindow?.focus();
};

const RunSession = () => {
  const venueSlug = useVenueSlug();
  const live = useLive();

  // The court whose End game sheet is open, or null when it's closed.
  const [endingCourt, setEndingCourt] = useState<Court | null>(null);

  // The open court whose Start game sheet is open, or null when it's closed.
  const [startingCourt, setStartingCourt] = useState<number | null>(null);

  // The queued player whose options sheet is open, or null when it's closed.
  const [optionsPlayer, setOptionsPlayer] = useState<QueuedPlayer | null>(null);

  // The court the Add court sheet was opened for, or null when it's closed. The sheet closes
  // if another device adds that court first, so a tap can't add the one after it.
  const [addingCourt, setAddingCourt] = useState<{
    sessionId: number;
    courtNumber: number;
  } | null>(null);

  // The session whose End session sheet is open, or null when it's closed. Keeps the sheet
  // from carrying over if another session starts in the meantime.
  const [endingSessionId, setEndingSessionId] = useState<number | null>(null);

  const [error, setError] = useState('');
  const addPlayerId = useId();

  if (live === undefined) {
    return <p className="p-6 text-center text-muted">Connecting…</p>;
  }

  // No session is running, or it was just ended.
  if (live === null) return <Navigate to={`/${venueSlug}/admin`} replace />;

  const { session, courts, standings } = live;
  // Everyone who joined, including players who left.
  const takenNames = standings.map((standing) => standing.name);
  const queue = live.queue.filter((player) => !player.sittingOut);
  const sittingOut = live.queue.filter((player) => player.sittingOut);
  const hasFreeCourt = courts.length < session.courtCount;
  const canStartGame =
    hasFreeCourt &&
    queue.filter((player) => player.inNextGame).length === GAME_SIZE;
  const isBlockedByPairs =
    hasFreeCourt && !canStartGame && queue.length >= GAME_SIZE;

  const optionsPartner = queue.find(
    (player) => player.id === optionsPlayer?.partnerId,
  );
  const partnerChoices = queue.filter(
    (player) => player.id !== optionsPlayer?.id && !player.partnerId,
  );

  /** Sends a change for this session. The live stream then updates the page. */
  const sendChange = async (method: string, path: string, body?: object) => {
    setError('');

    try {
      await send(method, `/sessions/${session.id}${path}`, body);
    } catch (error) {
      setError((error as Error).message);
    }
  };

  const changePlayer = (method: string, action: string, body?: object) => {
    sendChange(method, `/players/${optionsPlayer?.id}/${action}`, body);
    setOptionsPlayer(null);
  };

  const endGame = (winner: Winner | null) => {
    sendChange('POST', `/games/${endingCourt?.gameId}/end`, { winner });
    setEndingCourt(null);
  };

  const handleAddPlayer = (name: string) => {
    sendChange('POST', '/players', { name });
  };

  const handleOpenPlayerOptions = (player: QueuedPlayer) => {
    setOptionsPlayer(player);
  };

  const handleClosePlayerOptions = () => {
    setOptionsPlayer(null);
  };

  const handleMoveToFront = () => {
    changePlayer('POST', 'front');
  };

  const handleSitOut = () => {
    changePlayer('POST', 'sit-out');
  };

  const handleLockPartner = (partnerId: number) => {
    changePlayer('POST', 'partner', { partner_id: partnerId });
  };

  const handleUnlockPartner = () => {
    changePlayer('DELETE', 'partner');
  };

  const handleRemovePlayer = () => {
    changePlayer('POST', 'leave');
  };

  const createComeBackHandler = (player: QueuedPlayer) => () => {
    sendChange('POST', `/players/${player.id}/back`);
  };

  const handleOpenAddCourt = () => {
    setAddingCourt({
      sessionId: session.id,
      courtNumber: session.courtCount + 1,
    });
  };

  const handleCloseAddCourt = () => {
    setAddingCourt(null);
  };

  const handleAddCourt = () => {
    sendChange('POST', '/courts', { court_number: addingCourt?.courtNumber });
    setAddingCourt(null);
  };

  const createStartGameHandler = (courtNumber: number) => () => {
    setStartingCourt(courtNumber);
  };

  const handleCloseStartGame = () => {
    setStartingCourt(null);
  };

  const handleSitOutNextPlayer = (player: QueuedPlayer) => {
    sendChange('POST', `/players/${player.id}/sit-out`);
  };

  const handleStartGame = (players: QueuedPlayer[]) => {
    sendChange('POST', `/courts/${startingCourt}/games`, {
      player_ids: players.map((player) => player.id),
    });
    setStartingCourt(null);
  };

  const handleOpenEndSession = () => {
    setEndingSessionId(session.id);
  };

  const handleCloseEndSession = () => {
    setEndingSessionId(null);
  };

  const handleEndSession = () => {
    sendChange('POST', '/end');
    setEndingSessionId(null);
  };

  const handleOpenQrScreen = () => {
    openScreenWindow(`/${venueSlug}/screen/qr`, `lobby-qr-screen-${venueSlug}`);
  };

  const handleOpenLiveScreen = () => {
    openScreenWindow(
      `/${venueSlug}/screen/live`,
      `lobby-live-screen-${venueSlug}`,
    );
  };

  const createEndGameHandler = (court: Court) => () => {
    setEndingCourt(court);
  };

  const handleCloseSheet = () => {
    setEndingCourt(null);
  };

  const handleSaveResult = (winner: Winner) => {
    endGame(winner);
  };

  const handleEndWithoutResult = () => {
    endGame(null);
  };

  const renderCourt = (_: unknown, index: number) => {
    const courtNumber = index + 1;
    const court = courts.find((court) => court.courtNumber === courtNumber);

    if (!court) {
      return (
        <OpenCourtCard
          key={courtNumber}
          courtNumber={courtNumber}
          canStart={canStartGame}
          onStartGame={createStartGameHandler(courtNumber)}
        />
      );
    }

    return (
      <CourtCard
        key={courtNumber}
        {...court}
        onEndGame={createEndGameHandler(court)}
      />
    );
  };

  const renderSittingOut = (player: QueuedPlayer) => {
    return (
      <li
        key={player.id}
        className="flex min-h-14 items-center gap-3 border-t border-line bg-surface pr-1 pl-4 first:border-t-0"
      >
        <span
          className="min-w-0 flex-1 truncate font-semibold"
          title={player.name}
        >
          {player.name}
        </span>
        <button
          type="button"
          onClick={createComeBackHandler(player)}
          className="h-11 shrink-0 cursor-pointer rounded-xl px-3 text-sm font-semibold"
        >
          Come back
        </button>
      </li>
    );
  };

  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-4 py-3 lg:max-w-5xl">
          <div className="flex min-w-0 flex-col">
            <h1 className="break-words font-display text-xl font-bold lg:text-2xl">
              {session.name}
            </h1>
            <p className="text-sm text-muted">
              {session.courtCount}{' '}
              {session.courtCount === 1 ? 'court' : 'courts'} ·{' '}
              {courts.length * GAME_SIZE} playing · {queue.length} waiting
            </p>
          </div>
          {/* Venue screens, then End session. Icons only on small screens. */}
          <div className="flex shrink-0 items-center gap-2">
            <span className="mr-1 hidden text-sm font-semibold text-muted lg:inline">
              Open on a monitor
            </span>
            <button
              type="button"
              aria-label="QR screen"
              onClick={handleOpenQrScreen}
              className="flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-ink bg-surface font-semibold lg:px-4"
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
              <span className="hidden lg:inline">QR screen</span>
            </button>
            <button
              type="button"
              aria-label="Live screen"
              onClick={handleOpenLiveScreen}
              className="flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-ink font-semibold text-surface lg:px-4"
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
              <span className="hidden lg:inline">Live screen</span>
            </button>
            <button
              type="button"
              aria-label="End session"
              onClick={handleOpenEndSession}
              className="ml-1 flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2.5 rounded-xl font-semibold text-danger transition-colors hover:bg-danger/10 lg:px-4"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 3v9M18.4 6.6a9 9 0 1 1-12.8 0" />
              </svg>
              <span className="hidden lg:inline">End session</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-6 md:py-8 lg:max-w-5xl">
        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-ink bg-surface p-4 text-sm font-semibold"
          >
            {error}
          </p>
        )}
        {/* Phone/tablet: courts then queue. Desktop: courts (2/3) beside queue (1/3). */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section
            aria-labelledby="courts-heading"
            className="flex flex-col gap-3 lg:col-span-2"
          >
            <div className="flex h-11 items-center justify-between">
              <h2
                id="courts-heading"
                className="text-xs font-bold tracking-wider text-muted uppercase"
              >
                Courts
              </h2>
              {session.courtCount < MAX_COURTS && (
                <button
                  type="button"
                  onClick={handleOpenAddCourt}
                  className="h-11 cursor-pointer rounded-xl border border-ink bg-surface px-4 text-sm font-semibold"
                >
                  Add a court
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {Array.from({ length: session.courtCount }, renderCourt)}
            </div>
            {isBlockedByPairs && (
              <p className="text-sm text-muted">{BLOCKED_BY_PAIRS}</p>
            )}
          </section>
          <section
            aria-labelledby="queue-heading"
            className="flex flex-col gap-3"
          >
            <div className="flex items-center justify-between lg:h-11">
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
            <label
              htmlFor={addPlayerId}
              className="text-xs font-bold tracking-wider text-muted uppercase"
            >
              Add a player
            </label>
            <AddPlayerForm
              inputId={addPlayerId}
              takenNames={takenNames}
              onAdd={handleAddPlayer}
            />
            {sittingOut.length > 0 && (
              <>
                <h2 className="text-xs font-bold tracking-wider text-muted uppercase">
                  Sitting out · {sittingOut.length}
                </h2>
                <ul className="overflow-hidden rounded-2xl border border-line">
                  {sittingOut.map(renderSittingOut)}
                </ul>
              </>
            )}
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
        {startingCourt && (
          <StartGameSheet
            courtNumber={startingCourt}
            queue={queue}
            onSitOut={handleSitOutNextPlayer}
            onStart={handleStartGame}
            onClose={handleCloseStartGame}
          />
        )}
        {addingCourt?.sessionId === session.id &&
          addingCourt.courtNumber === session.courtCount + 1 && (
            <AddCourtSheet
              sessionName={session.name}
              courtNumber={addingCourt.courtNumber}
              onAddCourt={handleAddCourt}
              onClose={handleCloseAddCourt}
            />
          )}
        {endingSessionId === session.id && (
          <EndSessionSheet
            sessionName={session.name}
            gamesInPlay={courts.length}
            onEndSession={handleEndSession}
            onClose={handleCloseEndSession}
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
