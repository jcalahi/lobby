import { useEffect, useState } from 'react';

/** Formats a duration in ms as mm:ss, or h:mm:ss once it passes an hour. */
const formatElapsed = (ms: number) => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
};

/** Milliseconds since `startedAt`. Re-renders every second so it ticks. */
const useElapsed = (startedAt: string | Date) => {
  const [now, setNow] = useState(() => Date.now());

  const start = new Date(startedAt).getTime();

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return now - start;
};

export { formatElapsed, useElapsed };
