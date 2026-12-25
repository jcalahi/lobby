/** The most courts a session can have. */
const MAX_COURTS = 12;

type Team = [string, string];

type Court = {
  gameId: number;
  courtNumber: number;
  teamA: Team;
  teamB: Team;
  /** When the game started, as an ISO string. */
  startedAt: string;
};

export { MAX_COURTS };
export type { Court, Team };
