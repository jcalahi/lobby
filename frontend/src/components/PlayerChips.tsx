import { useState } from 'react';
import { LinkIcon } from './LinkIcon';

type PlayerChipsProps = {
  /** Places in line: one name, or the two names of a locked pair. */
  spots: string[][];
  onLock: (name: string, partner: string) => void;
  onUnlock: (name: string) => void;
  onRemove: (name: string) => void;
};

/** The players added so far, in the order they will queue. Tap two to lock them as partners. */
const PlayerChips = ({
  spots,
  onLock,
  onUnlock,
  onRemove,
}: PlayerChipsProps) => {
  /** The player waiting for a partner to be tapped. */
  const [selected, setSelected] = useState<string | null>(null);

  const soloCount = spots.filter((spot) => spot.length === 1).length;

  const createSelectHandler = (name: string) => () => {
    if (selected && selected !== name) onLock(selected, name);
    setSelected(selected ? null : name);
  };

  const createUnlockHandler = (name: string) => () => {
    onUnlock(name);
  };

  const createRemoveHandler = (name: string) => () => {
    if (name === selected) setSelected(null);
    onRemove(name);
  };

  const describeNextTap = () => {
    if (selected) {
      return `Tap a partner for ${selected}, or tap ${selected} again to cancel.`;
    }
    if (soloCount >= 2) return 'Tap two players to lock them as partners.';
    if (soloCount < spots.length) {
      return 'Tap the link between partners to unlock them.';
    }
    return '';
  };

  const renderRemoveButton = (name: string) => {
    return (
      <button
        type="button"
        aria-label={`Remove ${name}`}
        onClick={createRemoveHandler(name)}
        className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    );
  };

  const renderPlayer = (name: string) => {
    const isSelected = name === selected;

    return (
      <li
        key={name}
        className={`flex h-8 max-w-full items-center gap-0.5 rounded-full border pr-0.5 text-sm font-medium ${
          isSelected
            ? 'border-ink bg-ink text-surface'
            : 'border-line bg-surface text-muted'
        }`}
      >
        <button
          type="button"
          aria-pressed={isSelected}
          title={name}
          onClick={createSelectHandler(name)}
          className={`h-full min-w-0 cursor-pointer truncate rounded-l-full pl-3 ${
            isSelected ? '' : 'text-ink'
          }`}
        >
          {name}
        </button>
        {renderRemoveButton(name)}
      </li>
    );
  };

  const renderPair = ([first, second]: string[]) => {
    return (
      <li
        key={first}
        className="flex h-8 max-w-full items-center gap-0.5 rounded-full border border-court bg-highlight pr-0.5 pl-3 text-sm font-medium text-muted"
      >
        <span className="min-w-0 truncate text-ink" title={first}>
          {first}
        </span>
        {renderRemoveButton(first)}
        <button
          type="button"
          aria-label={`Unlock ${first} and ${second}`}
          onClick={createUnlockHandler(first)}
          className="flex h-7 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-court"
        >
          <LinkIcon />
        </button>
        <span className="min-w-0 truncate text-ink" title={second}>
          {second}
        </span>
        {renderRemoveButton(second)}
      </li>
    );
  };

  const renderSpot = (spot: string[]) => {
    return spot.length === 2 ? renderPair(spot) : renderPlayer(spot[0]);
  };

  return (
    <>
      <ul className="flex flex-wrap gap-1.5">{spots.map(renderSpot)}</ul>
      <p aria-live="polite" className="text-sm text-muted">
        {describeNextTap()}
      </p>
    </>
  );
};

export { PlayerChips };
