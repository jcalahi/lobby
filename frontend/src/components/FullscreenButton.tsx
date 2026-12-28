import { useEffect, useState } from 'react';

const isFullscreen = () => document.fullscreenElement !== null;

/**
 * Floating "Full screen" button for the venue screens.
 * Browsers only allow full screen after a click, so the admin clicks this once
 * after dragging the window to the monitor. It hides while in full screen, and on
 * phones and small tablets, where it would cover the page.
 */
const FullscreenButton = () => {
  const [isHidden, setIsHidden] = useState(isFullscreen);

  useEffect(() => {
    const handleChange = () => setIsHidden(isFullscreen());
    document.addEventListener('fullscreenchange', handleChange);
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, []);

  const handleClick = () => {
    document.documentElement.requestFullscreen();
  };

  if (isHidden) return null;

  return (
    <button
      type="button"
      onClick={handleClick}
      className="fixed top-4 right-4 hidden h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-4 font-semibold text-ink shadow-md lg:flex"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      </svg>
      Full screen
    </button>
  );
};

export { FullscreenButton };
