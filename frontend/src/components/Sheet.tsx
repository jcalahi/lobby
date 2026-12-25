import {
  useLayoutEffect,
  useRef,
  type ReactNode,
  type SyntheticEvent,
} from 'react';

type SheetProps = {
  /** Small text above the title. */
  label: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/** A modal that sits at the bottom on phones and is centered on larger screens. */
const Sheet = ({ label, title, onClose, children }: SheetProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Open as a modal when the sheet is shown: adds the backdrop, traps focus and closes on Esc.
  // Closing it before it leaves the page returns focus to the button that opened it,
  // which needs a layout effect: a normal effect cleans up too late.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  // In development, StrictMode closes and reopens the dialog, so its close event arrives
  // while the dialog is open again. Ignore that one.
  const handleClose = (e: SyntheticEvent<HTMLDialogElement>) => {
    if (!e.currentTarget.open) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      aria-labelledby="sheet-heading"
      className="mx-0 mt-auto mb-0 w-full max-w-none rounded-t-3xl bg-surface p-5 pb-7 text-ink backdrop:bg-ink/50 md:m-auto md:max-w-md md:rounded-3xl"
    >
      <div className="flex flex-col gap-5">
        <header className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="truncate text-sm font-semibold text-muted">{label}</p>
            <h2
              id="sheet-heading"
              className="truncate font-display text-2xl font-bold"
              title={title}
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-ink"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
};

export { Sheet };
