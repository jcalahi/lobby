import { QRCodeSVG } from 'qrcode.react';
import { FullscreenButton } from '../../components/FullscreenButton';

type Feature = {
  title: string;
  text: string;
};

// TODO: use the venue's own URL once venues exist, e.g. /riverside
const PLAYER_PATH = '/play';

const FEATURES: Feature[] = [
  { title: 'Live courts', text: 'who’s playing now' },
  { title: 'Up next', text: 'who plays the next game' },
  { title: 'Leaderboard', text: 'today’s win rates' },
];

/** Venue monitor: a big QR code that opens the player dashboard. Stacks on phones. */
const QrScreen = () => {
  const playerUrl = `${window.location.origin}${PLAYER_PATH}`;
  const shortUrl = `${window.location.host}${PLAYER_PATH}`;

  const renderFeature = (feature: Feature) => {
    return (
      <li
        key={feature.title}
        className="flex items-baseline gap-3 text-base lg:text-xl 2xl:text-3xl"
      >
        <strong className="shrink-0 font-display text-lg lg:text-2xl 2xl:text-4xl">
          {feature.title}
        </strong>
        <span>{feature.text}</span>
      </li>
    );
  };

  return (
    <main className="grid min-h-dvh grid-cols-1 bg-surface text-ink lg:h-dvh lg:grid-cols-2">
      <section className="flex flex-col justify-between gap-8 bg-ball p-6 sm:p-10 lg:p-16 2xl:p-24">
        <div className="flex flex-col gap-3 lg:gap-5">
          <p className="text-sm font-bold tracking-widest uppercase lg:text-lg 2xl:text-2xl">
            Open play
          </p>
          <h1 className="font-display text-4xl leading-none font-bold tracking-tight text-balance sm:text-5xl lg:text-7xl 2xl:text-9xl">
            Scan to follow open play
          </h1>
        </div>
        <ul className="flex flex-col gap-3">{FEATURES.map(renderFeature)}</ul>
      </section>
      <section className="flex flex-col items-center justify-center gap-6 p-6 sm:p-12">
        <div className="w-full max-w-80 rounded-3xl border-2 border-ink p-6 xl:max-w-96 2xl:max-w-xl">
          <QRCodeSVG
            value={playerUrl}
            size={512}
            fgColor="currentColor"
            title="QR code for the player dashboard"
            className="h-auto w-full"
          />
        </div>
        <p className="text-center text-base text-muted lg:text-xl 2xl:text-3xl">
          or go to{' '}
          <strong className="font-display text-lg break-words text-ink lg:text-2xl 2xl:text-4xl">
            {shortUrl}
          </strong>
        </p>
        <p className="text-base text-muted lg:text-lg 2xl:text-2xl">
          No app, no sign-up.
        </p>
      </section>
      <FullscreenButton />
    </main>
  );
};

export { QrScreen };
