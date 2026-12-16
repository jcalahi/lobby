type QueuedPlayer = {
  id: string;
  name: string;
  gamesPlayed: number;
  /** When the player joined (or rejoined) the queue, as an ISO string. */
  queuedAt: string;
  /** Set on both players of a locked pair. */
  partnerId?: string;
};

/** A place in line: one player, or a locked pair. */
type Spot = QueuedPlayer[];

const NEXT_GAME_SIZE = 4;

/** Puts locked partners together so each pair takes one spot in line. */
const groupIntoSpots = (players: QueuedPlayer[]) => {
  const spots: Spot[] = [];
  const placed = new Set<string>();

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
 * Which spots fill the next game, front to back.
 * A pair that doesn't fit is skipped and keeps its place for the game after.
 */
const markNextGame = (spots: Spot[]) => {
  let openPlaces = NEXT_GAME_SIZE;

  return spots.map((spot) => {
    const fits = spot.length <= openPlaces;
    if (fits) openPlaces -= spot.length;
    return fits;
  });
};

/** The players who fill the next game, in queue order. */
const getNextGamePlayers = (players: QueuedPlayer[]) => {
  const spots = groupIntoSpots(players);
  const isNextGame = markNextGame(spots);

  return spots.filter((_spot, index) => isNextGame[index]).flat();
};

export { getNextGamePlayers, groupIntoSpots, markNextGame };
export type { QueuedPlayer, Spot };
