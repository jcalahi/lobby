import { Sheet } from './Sheet';

type AddCourtSheetProps = {
  sessionName: string;
  courtNumber: number;
  onAddCourt: () => void;
  onClose: () => void;
};

const AddCourtSheet = ({
  sessionName,
  courtNumber,
  onAddCourt,
  onClose,
}: AddCourtSheetProps) => {
  return (
    <Sheet
      label={sessionName}
      title={`Add court ${courtNumber}?`}
      onClose={onClose}
    >
      <p className="text-muted">You can’t remove a court later.</p>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onAddCourt}
          className="h-14 cursor-pointer rounded-2xl bg-ink font-display text-lg font-bold text-surface"
        >
          Add court {courtNumber}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="h-11 cursor-pointer rounded-xl text-sm font-semibold text-ink"
        >
          Cancel
        </button>
      </div>
    </Sheet>
  );
};

export { AddCourtSheet };
