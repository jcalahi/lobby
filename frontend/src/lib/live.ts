import { useEffect, useState } from 'react';
import type { Court } from './courts';
import type { QueuedPlayer } from './queue';
import type { Standing } from './standings';
import { useVenueSlug } from './venue';

type Live = {
  session: { id: number; name: string; courtCount: number };
  courts: Court[];
  queue: QueuedPlayer[];
  standings: Standing[];
};

const RECONNECT_MS = 3000;
const KEEP_AWAKE_MS = 5 * 60 * 1000;

const toCamelCase = (key: string) =>
  key.replace(/_(\w)/g, (_match, letter: string) => letter.toUpperCase());

/** Renames the keys of every object, e.g. court_number to courtNumber. */
const renameKeys = (_key: string, value: unknown) => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [toCamelCase(key), item]),
  );
};

/**
 * The session running at the venue in the URL, updated live.
 * Undefined while connecting, null when no session is running.
 */
const useLive = () => {
  const venueSlug = useVenueSlug();
  const [live, setLive] = useState<Live | null>();
  const isRunning = Boolean(live);

  useEffect(() => {
    let stream: EventSource;
    let timer: ReturnType<typeof setTimeout>;

    const handleMessage = (event: MessageEvent<string>) => {
      setLive(JSON.parse(event.data, renameKeys));
    };

    // The browser reconnects by itself, except when the server answers with an error.
    const handleError = () => {
      if (stream.readyState === EventSource.CLOSED) {
        timer = setTimeout(connect, RECONNECT_MS);
      }
    };

    const connect = () => {
      stream = new EventSource(`/api/venues/${venueSlug}/stream`);
      stream.onmessage = handleMessage;
      stream.onerror = handleError;
    };

    connect();

    return () => {
      stream.close();
      clearTimeout(timer);
    };
  }, [venueSlug]);

  // The free hosting plan stops the server after 15 minutes without requests,
  // and an open stream doesn't count as one.
  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const keepAwake = () => {
      // The next one tries again, so a failed request doesn't matter.
      fetch(`/api/venues/${venueSlug}/live`).catch(() => {});
    };
    const timer = setInterval(keepAwake, KEEP_AWAKE_MS);

    return () => clearInterval(timer);
  }, [isRunning, venueSlug]);

  return live;
};

/** What to show in place of a session. */
const describeNoSession = (live: null | undefined) =>
  live === null ? 'No session is running right now.' : 'Connecting…';

export { describeNoSession, useLive };
