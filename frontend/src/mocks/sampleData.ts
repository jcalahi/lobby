// TODO: replace with data from the API / SSE stream
import type { Court } from '../lib/courts';
import type { QueuedPlayer } from '../lib/queue';
import type { Standing } from '../lib/standings';

const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60 * 1000).toISOString();

const SAMPLE_COURTS: Court[] = [
  {
    courtNumber: 1,
    teamA: ['Maya R.', 'Ben T.'],
    teamB: ['Priya S.', 'Dan K.'],
    startedAt: minutesAgo(12),
  },
  {
    courtNumber: 2,
    teamA: ['Leo M.', 'Ana G.'],
    teamB: ['Chris P.', 'Omar H.'],
    startedAt: minutesAgo(4),
  },
  {
    courtNumber: 3,
    teamA: ['Zoe K.', 'Ian P.'],
    teamB: ['Mia L.', 'Sam R.'],
    startedAt: minutesAgo(1),
  },
];

// Sofia and Eli are a locked pair: they share spot 4, so Tom fills the next game.
const SAMPLE_QUEUE: QueuedPlayer[] = [
  { id: 'p1', name: 'Jess L.', gamesPlayed: 2, queuedAt: minutesAgo(9) },
  { id: 'p2', name: 'Kate W.', gamesPlayed: 2, queuedAt: minutesAgo(9) },
  { id: 'p3', name: 'Raj N.', gamesPlayed: 3, queuedAt: minutesAgo(6) },
  {
    id: 'p4',
    name: 'Sofia D.',
    gamesPlayed: 3,
    queuedAt: minutesAgo(6),
    partnerId: 'p5',
  },
  {
    id: 'p5',
    name: 'Eli F.',
    gamesPlayed: 3,
    queuedAt: minutesAgo(6),
    partnerId: 'p4',
  },
  { id: 'p6', name: 'Tom B.', gamesPlayed: 3, queuedAt: minutesAgo(2) },
  { id: 'p7', name: 'Grace C.', gamesPlayed: 4, queuedAt: minutesAgo(1) },
  { id: 'p8', name: 'Noah V.', gamesPlayed: 4, queuedAt: minutesAgo(0) },
];

const SAMPLE_STANDINGS: Standing[] = [
  { id: 'p7', name: 'Grace C.', gamesPlayed: 4, wins: 3 },
  { id: 'p9', name: 'Maya R.', gamesPlayed: 4, wins: 3 },
  { id: 'p3', name: 'Raj N.', gamesPlayed: 3, wins: 2 },
  { id: 'p4', name: 'Sofia D.', gamesPlayed: 3, wins: 2 },
  { id: 'p10', name: 'Leo M.', gamesPlayed: 3, wins: 2 },
  { id: 'p11', name: 'Ben T.', gamesPlayed: 4, wins: 2 },
  { id: 'p8', name: 'Noah V.', gamesPlayed: 4, wins: 2 },
  { id: 'p12', name: 'Priya S.', gamesPlayed: 4, wins: 2 },
  { id: 'p1', name: 'Jess L.', gamesPlayed: 2, wins: 1 },
  { id: 'p13', name: 'Dan K.', gamesPlayed: 4, wins: 1 },
  { id: 'p5', name: 'Eli F.', gamesPlayed: 3, wins: 1 },
  { id: 'p6', name: 'Tom B.', gamesPlayed: 3, wins: 1 },
  { id: 'p14', name: 'Ana G.', gamesPlayed: 3, wins: 1 },
  { id: 'p15', name: 'Omar H.', gamesPlayed: 3, wins: 1 },
  { id: 'p16', name: 'Chris P.', gamesPlayed: 3, wins: 0 },
  { id: 'p2', name: 'Kate W.', gamesPlayed: 2, wins: 0 },
];

export { SAMPLE_COURTS, SAMPLE_QUEUE, SAMPLE_STANDINGS };
