type Standing = {
  playerId: number;
  name: string;
  gamesPlayed: number;
  wins: number;
};

const winRate = (standing: Standing) =>
  standing.gamesPlayed > 0 ? standing.wins / standing.gamesPlayed : 0;

const formatPercent = (standing: Standing) =>
  `${Math.round(winRate(standing) * 100)}%`;

/**
 * Players who finished a game, best win rate first.
 * Ties go to whoever played more, then by name.
 */
const rankStandings = (standings: Standing[]) => {
  return standings
    .filter((standing) => standing.gamesPlayed > 0)
    .sort(
      (a, b) =>
        winRate(b) - winRate(a) ||
        b.gamesPlayed - a.gamesPlayed ||
        a.name.localeCompare(b.name),
    );
};

export { formatPercent, rankStandings };
export type { Standing };
