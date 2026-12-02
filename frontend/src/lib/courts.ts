type Team = [string, string];

type Court = {
  courtNumber: number;
  teamA: Team;
  teamB: Team;
  /** When the game started, e.g. an ISO string from the API. */
  startedAt: string | Date;
};

export type { Court, Team };
