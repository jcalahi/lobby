import { useState, type ChangeEvent, type SubmitEvent } from 'react';

type AddPlayerFormProps = {
  /** Connects the input to its label. */
  inputId: string;
  /** Names already in the session. Each name can only be used once. */
  takenNames: string[];
  onAdd: (name: string) => void;
};

const AddPlayerForm = ({ inputId, takenNames, onAdd }: AddPlayerFormProps) => {
  const [playerName, setPlayerName] = useState('');

  const newPlayer = playerName.trim();
  const isDuplicate = takenNames.includes(newPlayer);

  const handlePlayerNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    setPlayerName(e.target.value);
  };

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    onAdd(newPlayer);
    setPlayerName('');
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          className="h-12 min-w-0 flex-1 rounded-xl border border-field bg-surface px-3.5 text-base text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none"
          type="text"
          value={playerName}
          placeholder="Add a player name"
          id={inputId}
          onChange={handlePlayerNameChange}
        />
        <button
          type="submit"
          aria-label="Add player"
          disabled={!newPlayer || isDuplicate}
          className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-ink text-surface disabled:opacity-40 enabled:cursor-pointer"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </form>
      {isDuplicate && (
        <p role="alert" className="text-sm text-muted">
          {newPlayer} is already added.
        </p>
      )}
    </>
  );
};

export { AddPlayerForm };
