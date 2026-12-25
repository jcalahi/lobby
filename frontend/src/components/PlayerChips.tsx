type PlayerChipsProps = {
  names: string[];
  onRemove: (name: string) => void;
};

/** The players added so far, in the order they will queue. */
const PlayerChips = ({ names, onRemove }: PlayerChipsProps) => {
  const createRemoveHandler = (name: string) => () => {
    onRemove(name);
  };

  const renderChip = (name: string) => {
    return (
      <li
        key={name}
        className="flex h-8 max-w-full items-center gap-0.5 rounded-full border border-line bg-surface pr-0.5 pl-3 text-sm font-medium"
      >
        <span className="min-w-0 truncate" title={name}>
          {name}
        </span>
        <button
          type="button"
          aria-label={`Remove ${name}`}
          onClick={createRemoveHandler(name)}
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted cursor-pointer"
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
      </li>
    );
  };

  return <ul className="flex flex-wrap gap-1.5">{names.map(renderChip)}</ul>;
};

export { PlayerChips };
