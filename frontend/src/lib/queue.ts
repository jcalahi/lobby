type QueuedPlayer = {
  id: number;
  name: string;
  gamesPlayed: number;
  /** When the player joined (or rejoined) the queue, as an ISO string. */
  queuedAt: string;
  /** Set on both players of a locked pair. */
  partnerId: number | null;
  sittingOut: boolean;
  inNextGame: boolean;
};

/** A place in line: one player, or a locked pair. */
type Spot = QueuedPlayer[];

const GAME_SIZE = 4;

/** Shown when enough players are waiting, but the pairs don't fit in a game. */
const BLOCKED_BY_PAIRS =
  'No game can start with these pairs. Add a player or unlock a pair.';

/** Puts locked partners together so each pair takes one spot in line. */
const groupIntoSpots = (players: QueuedPlayer[]) => {
  const spots: Spot[] = [];
  const placed = new Set<number>();

  for (const player of players) {
    if (placed.has(player.id)) continue;

    const partner = players.find((other) => other.id === player.partnerId);
    const spot = partner ? [player, partner] : [player];

    spot.forEach((member) => placed.add(member.id));
    spots.push(spot);
  }

  return spots;
};

/**
 * How many courts can start with these places in line.
 * Follows pick_next_game in backend/lobby/queue.py: a pair that doesn't fit waits for the next game.
 */
const countStartingGames = (spots: unknown[][], courts: number) => {
  let waiting = spots;

  for (let games = 0; games < courts; games++) {
    const skipped: unknown[][] = [];
    let openPlaces = GAME_SIZE;

    for (const spot of waiting) {
      if (spot.length <= openPlaces) openPlaces -= spot.length;
      else skipped.push(spot);
    }

    if (openPlaces > 0) return games;
    waiting = skipped;
  }

  return courts;
};

export { BLOCKED_BY_PAIRS, countStartingGames, GAME_SIZE, groupIntoSpots };
export type { QueuedPlayer, Spot };
