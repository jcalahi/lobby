type Standing = {
  id: string;
  name: string;
  gamesPlayed: number;
  wins: number;
};

const winRate = (standing: Standing) =>
  standing.gamesPlayed > 0 ? standing.wins / standing.gamesPlayed : 0;

const formatPercent = (standing: Standing) =>
  `${Math.round(winRate(standing) * 100)}%`;

/** Best win rate first; ties go to whoever played more, then by name. */
const rankStandings = (standings: Standing[]) => {
  return [...standings].sort(
    (a, b) =>
      winRate(b) - winRate(a) ||
      b.gamesPlayed - a.gamesPlayed ||
      a.name.localeCompare(b.name),
  );
};

export { formatPercent, rankStandings };
export type { Standing };
