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

const getWaiting = (players: QueuedPlayer[]) =>
  players.filter((player) => !player.sittingOut);

const getSittingOut = (players: QueuedPlayer[]) =>
  players.filter((player) => player.sittingOut);

const getNextGamePlayers = (players: QueuedPlayer[]) =>
  players.filter((player) => player.inNextGame);

export {
  GAME_SIZE,
  getNextGamePlayers,
  getSittingOut,
  getWaiting,
  groupIntoSpots,
};
export type { QueuedPlayer, Spot };
