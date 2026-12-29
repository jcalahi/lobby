import { useId, useState, type ChangeEvent } from 'react';
import { Navigate } from 'react-router';
import { AddPlayerForm } from '../../components/AddPlayerForm';
import { PlayerChips } from '../../components/PlayerChips';
import { send } from '../../lib/api';
import { MAX_COURTS } from '../../lib/courts';
import { useLive } from '../../lib/live';
import {
  BLOCKED_BY_PAIRS,
  countStartingGames,
  GAME_SIZE,
} from '../../lib/queue';
import { useVenueSlug } from '../../lib/venue';

const MIN_COURTS = 1;
const MAX_NAME_LENGTH = 30;

/** e.g. "1 of 2 courts can start · 4 playing, 2 waiting" */
const describeFirstRound = (
  courts: number,
  playerCount: number,
  games: number,
) => {
  if (playerCount < GAME_SIZE) {
    return `Add at least ${GAME_SIZE} players to start a game.`;
  }

  if (games === 0) return BLOCKED_BY_PAIRS;

  const playing = games * GAME_SIZE;
  const waiting = playerCount - playing;
  const courtLabel = courts === 1 ? 'court' : 'courts';

  return `${games} of ${courts} ${courtLabel} can start · ${playing} playing, ${waiting} waiting`;
};

const CreateSession = () => {
  const [sessionName, setSessionName] = useState('');
  const [courts, setCourts] = useState(1);
  const [players, setPlayers] = useState<string[]>([]);
  /** Locked partners, each in the order they were added. */
  const [pairs, setPairs] = useState<string[][]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');

  const sessionNameId = useId();
  const courtsLabelId = useId();
  const playerNameId = useId();

  const venueSlug = useVenueSlug();
  const live = useLive();

  // A pair takes the place of the partner who was added first.
  const spots = players.flatMap((name) => {
    const pair = pairs.find((partners) => partners.includes(name));
    if (!pair) return [[name]];
    return pair[0] === name ? [pair] : [];
  });
  const games = countStartingGames(spots, courts);
  const canCreate = sessionName.trim() !== '' && games > 0 && !isCreating;

  const handleSessionNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSessionName(e.target.value);
  };

  const handleRemoveCourt = () => {
    setCourts((count) => count - 1);
  };

  const handleAddCourt = () => {
    setCourts((count) => count + 1);
  };

  const handleAddPlayer = (name: string) => {
    setPlayers((current) => [...current, name]);
  };

  const handleLock = (name: string, partner: string) => {
    const pair = players.filter(
      (player) => player === name || player === partner,
    );
    setPairs((current) => [...current, pair]);
  };

  const handleUnlock = (name: string) => {
    setPairs((current) => current.filter((pair) => !pair.includes(name)));
  };

  const handleRemovePlayer = (name: string) => {
    handleUnlock(name);
    setPlayers((current) => current.filter((player) => player !== name));
  };

  const handleCreateSession = async () => {
    setIsCreating(true);
    setError('');

    try {
      const response = await send('POST', `/venues/${venueSlug}/sessions`, {
        name: sessionName.trim(),
        court_count: courts,
      });
      const session: { id: number } = await response.json();

      // One at a time, so they queue in the order they were added.
      const ids = new Map<string, number>();
      for (const name of players) {
        const response = await send('POST', `/sessions/${session.id}/players`, {
          name,
        });
        const player: { id: number } = await response.json();
        ids.set(name, player.id);
      }

      // Before the games start, so partners are on the same team from the first one.
      for (const [first, second] of pairs) {
        await send(
          'POST',
          `/sessions/${session.id}/players/${ids.get(first)}/partner`,
          { partner_id: ids.get(second) },
        );
      }

      await send('POST', `/sessions/${session.id}/games`);
    } catch (error) {
      setError((error as Error).message);
    }

    setIsCreating(false);
  };

  // Also runs after creating a session, once everything is saved.
  if (live && !isCreating) {
    return <Navigate to={`/${venueSlug}/admin/session`} replace />;
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-6 md:py-12 lg:max-w-5xl">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-bold lg:text-4xl">Lobby</h1>
      </header>
      {/* Phone and tablet: one white card. Desktop: 5-column grid with two cards. */}
      <div className="grid grid-cols-1 gap-5 rounded-3xl border border-line bg-surface p-5 md:p-8 lg:grid-cols-5 lg:grid-rows-[auto_1fr] lg:gap-x-6 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
        {/* Settings: left card on desktop */}
        <section
          aria-label="Session settings"
          className="flex flex-col gap-5 lg:col-span-2 lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:p-6"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={sessionNameId} className="text-sm font-semibold">
              Session name
            </label>
            <input
              className="h-12 rounded-xl border border-field bg-surface px-3.5 text-base font-medium text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none"
              type="text"
              value={sessionName}
              maxLength={MAX_NAME_LENGTH}
              placeholder="Give this session a name"
              id={sessionNameId}
              onChange={handleSessionNameChange}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span id={courtsLabelId} className="text-sm font-semibold">
              Courts
            </span>
            <div
              role="group"
              aria-labelledby={courtsLabelId}
              className="flex h-12 items-center justify-between rounded-xl border border-field bg-surface px-0.5"
            >
              <button
                type="button"
                aria-label="Remove a court"
                disabled={courts <= MIN_COURTS}
                onClick={handleRemoveCourt}
                className="size-11 rounded-lg text-2xl text-ink disabled:text-field enabled:cursor-pointer"
              >
                −
              </button>
              <output
                aria-live="polite"
                className="font-display text-xl font-bold"
              >
                {courts}
              </output>
              <button
                type="button"
                aria-label="Add a court"
                disabled={courts >= MAX_COURTS}
                onClick={handleAddCourt}
                className="size-11 rounded-lg text-2xl text-ink disabled:text-field enabled:cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </section>
        {/* Players: right card on desktop, spanning both rows */}
        <section
          aria-label="Players"
          className="flex flex-col gap-2 lg:col-span-3 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:min-h-96 lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:p-6"
        >
          <div className="flex items-baseline justify-between">
            <label htmlFor={playerNameId} className="text-sm font-semibold">
              Players
            </label>
            <span className="text-sm text-muted">{players.length} added</span>
          </div>
          <AddPlayerForm
            inputId={playerNameId}
            takenNames={players}
            onAdd={handleAddPlayer}
          />
          {players.length > 0 && (
            <PlayerChips
              spots={spots}
              onLock={handleLock}
              onUnlock={handleUnlock}
              onRemove={handleRemovePlayer}
            />
          )}
        </section>
        {/* Summary + button: last on phone/tablet, under the settings card on desktop */}
        <div className="flex flex-col gap-3 lg:col-span-2 lg:col-start-1 lg:row-start-2 lg:self-start">
          <p aria-live="polite" className="text-sm text-muted">
            {describeFirstRound(courts, players.length, games)}
          </p>
          {error && (
            <p role="alert" className="text-sm font-semibold">
              {error}
            </p>
          )}
          <button
            type="button"
            disabled={!canCreate}
            onClick={handleCreateSession}
            className="h-14 w-full rounded-2xl bg-ball font-display text-lg font-bold text-ink disabled:opacity-40 enabled:cursor-pointer"
          >
            {isCreating ? 'Creating…' : 'Create session'}
          </button>
        </div>
      </div>
    </main>
  );
};

export { CreateSession };
