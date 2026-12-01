type Standing = {
  id: string;
  name: string;
  gamesPlayed: number;
  wins: number;
};

type LeaderboardProps = {
  standings: Standing[];
};

const PODIUM_SIZE = 3;

// One colour that fades with rank: 1st is the strongest.
const PODIUM_STYLES = ['bg-ball', 'bg-ball/55', 'bg-ball/25'];

const pluralize = (count: number, word: string, plural = `${word}s`) =>
  `${count} ${count === 1 ? word : plural}`;

const winRate = (standing: Standing) =>
  standing.gamesPlayed > 0 ? standing.wins / standing.gamesPlayed : 0;

const formatPercent = (standing: Standing) =>
  `${Math.round(winRate(standing) * 100)}%`;

const formatRecord = (standing: Standing) =>
  `${standing.wins}–${standing.gamesPlayed - standing.wins}`;

/** Best win rate first; ties go to whoever played more, then by name. */
const rankStandings = (standings: Standing[]) => {
  return [...standings].sort(
    (a, b) =>
      winRate(b) - winRate(a) ||
      b.gamesPlayed - a.gamesPlayed ||
      a.name.localeCompare(b.name),
  );
};

const Leaderboard = ({ standings }: LeaderboardProps) => {
  const ranked = rankStandings(standings);
  const podium = ranked.slice(0, PODIUM_SIZE);

  const renderPodiumCard = (standing: Standing, index: number) => {
    return (
      <li
        key={standing.id}
        className={`flex min-w-0 flex-col gap-2 rounded-2xl p-3 text-ink ${PODIUM_STYLES[index]}`}
      >
        <span className="font-display text-sm font-bold">#{index + 1}</span>
        <span className="truncate font-bold" title={standing.name}>
          {standing.name}
        </span>
        <span className="flex flex-col">
          <span className="font-display text-2xl leading-none font-bold">
            {formatPercent(standing)}
          </span>
          <span className="text-xs font-semibold">win rate</span>
        </span>
        <span className="flex flex-col text-xs">
          <span>
            {pluralize(standing.wins, 'win')} ·{' '}
            {pluralize(standing.gamesPlayed - standing.wins, 'loss', 'losses')}
          </span>
          <span>{pluralize(standing.gamesPlayed, 'game')} played</span>
        </span>
      </li>
    );
  };

  const renderRow = (standing: Standing, index: number) => {
    const percent = formatPercent(standing);

    return (
      <tr key={standing.id} className="border-t border-line">
        <td className="h-11 pl-4 font-display font-bold text-muted tabular-nums">
          {index + 1}
        </td>
        <td className="max-w-0 truncate pl-1 font-medium" title={standing.name}>
          {standing.name}
        </td>
        <td className="px-2 text-right tabular-nums">{standing.gamesPlayed}</td>
        <td className="px-2 text-right text-muted tabular-nums">
          {formatRecord(standing)}
        </td>
        <td className="pr-4 pl-2">
          <span className="flex flex-col items-end gap-1">
            <span className="font-bold tabular-nums">{percent}</span>
            <span
              aria-hidden="true"
              className="h-1 w-12 overflow-hidden rounded-full bg-line"
            >
              <span
                className="block h-full bg-court"
                style={{ width: percent }}
              />
            </span>
          </span>
        </td>
      </tr>
    );
  };

  if (standings.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-field p-4 text-center text-sm text-muted">
        No games finished yet.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ol aria-label="Top three" className="grid grid-cols-3 gap-2">
        {podium.map(renderPodiumCard)}
      </ol>
      <section
        aria-labelledby="standings-heading"
        className="flex flex-col gap-2"
      >
        <div className="flex items-baseline justify-between">
          <h2
            id="standings-heading"
            className="text-xs font-bold tracking-wider text-muted uppercase"
          >
            All players · {standings.length}
          </h2>
          <span className="text-xs text-muted">By win rate, then games</span>
        </div>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <table className="w-full text-sm">
            <thead className="text-xs font-bold tracking-wide text-muted uppercase">
              <tr>
                <th scope="col" className="w-8 py-2 pl-4 text-left">
                  #
                </th>
                <th scope="col" className="py-2 pl-1 text-left">
                  Player
                </th>
                <th scope="col" className="px-2 py-2 text-right">
                  Games
                </th>
                <th scope="col" className="px-2 py-2 text-right">
                  W–L
                </th>
                <th scope="col" className="w-16 py-2 pr-4 pl-2 text-right">
                  Win %
                </th>
              </tr>
            </thead>
            <tbody>{ranked.map(renderRow)}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export { Leaderboard };
export type { Standing };
