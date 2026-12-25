type Team = [string, string];

type Court = {
  gameId: number;
  courtNumber: number;
  teamA: Team;
  teamB: Team;
  /** When the game started, as an ISO string. */
  startedAt: string;
};

export type { Court, Team };
