import { useState } from 'react';
import type { QueuedPlayer } from '../lib/queue';
import { Sheet } from './Sheet';

type PlayerOptionsSheetProps = {
  player: QueuedPlayer;
  /** The player's locked partner, if they have one. */
  partner?: QueuedPlayer;
  /** Waiting players who can be locked with this player. */
  partnerChoices: QueuedPlayer[];
  onMoveToFront: () => void;
  onSitOut: () => void;
  onLockPartner: (partnerId: string) => void;
  onUnlockPartner: () => void;
  onRemove: () => void;
  onClose: () => void;
};

type OptionButtonProps = {
  label: string;
  hint: string;
  onClick: () => void;
};

const OptionButton = ({ label, hint, onClick }: OptionButtonProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 cursor-pointer flex-col items-start justify-center rounded-2xl border border-field px-4 py-2 text-left"
    >
      <span className="font-semibold">{label}</span>
      <span className="text-xs text-muted">{hint}</span>
    </button>
  );
};

const PlayerOptionsSheet = ({
  player,
  partner,
  partnerChoices,
  onMoveToFront,
  onSitOut,
  onLockPartner,
  onUnlockPartner,
  onRemove,
  onClose,
}: PlayerOptionsSheetProps) => {
  const [isChoosingPartner, setIsChoosingPartner] = useState(false);

  const handleChoosePartner = () => {
    setIsChoosingPartner(true);
  };

  const handleBack = () => {
    setIsChoosingPartner(false);
  };

  const createLockHandler = (partnerId: string) => () => {
    onLockPartner(partnerId);
  };

  const describeSheet = () => {
    if (isChoosingPartner) return 'Lock with a partner';
    if (partner) return `Locked with ${partner.name}`;
    return 'Player options';
  };

  const renderActions = () => {
    return (
      <div className="flex flex-col gap-2">
        <OptionButton
          label="Move to front"
          hint={
            partner ? 'Both play in the next game' : 'Plays in the next game'
          }
          onClick={onMoveToFront}
        />
        <OptionButton
          label="Sit out"
          hint={
            partner
              ? 'Both leave the queue until they’re back'
              : 'Leaves the queue until they’re back'
          }
          onClick={onSitOut}
        />
        {partner ? (
          <OptionButton
            label="Unlock pair"
            hint={`Play separately from ${partner.name}`}
            onClick={onUnlockPartner}
          />
        ) : (
          <OptionButton
            label="Lock with partner…"
            hint="Always play on the same team"
            onClick={handleChoosePartner}
          />
        )}
        <OptionButton
          label="Left the session"
          hint="Removed from the queue, stats are kept"
          onClick={onRemove}
        />
      </div>
    );
  };

  const renderPartnerChoice = (choice: QueuedPlayer) => {
    return (
      <li key={choice.id}>
        <button
          type="button"
          onClick={createLockHandler(choice.id)}
          className="flex h-12 w-full cursor-pointer items-center rounded-xl px-3 text-left font-semibold transition-colors hover:bg-highlight"
        >
          <span className="truncate" title={choice.name}>
            {choice.name}
          </span>
        </button>
      </li>
    );
  };

  const renderPartnerChoices = () => {
    return (
      <div className="flex flex-col gap-2">
        {partnerChoices.length > 0 ? (
          <ul className="flex max-h-80 flex-col overflow-y-auto rounded-2xl border border-field p-1">
            {partnerChoices.map(renderPartnerChoice)}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-field p-4 text-center text-sm text-muted">
            No other waiting players are free to pair.
          </p>
        )}
        <button
          type="button"
          onClick={handleBack}
          className="h-11 cursor-pointer rounded-xl text-sm font-semibold text-ink"
        >
          Back
        </button>
      </div>
    );
  };

  return (
    <Sheet label={describeSheet()} title={player.name} onClose={onClose}>
      {isChoosingPartner ? renderPartnerChoices() : renderActions()}
    </Sheet>
  );
};

export { PlayerOptionsSheet };
