import { useEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { useVenueSlug } from '../lib/venue';

/** Shows the venue's pages, or a message if no venue has the slug in the URL. */
const RequireVenue = () => {
  const venueSlug = useVenueSlug();
  // The page shows while checking, so the check never slows down a real venue.
  const [isMissing, setIsMissing] = useState(false);

  useEffect(() => {
    const checkVenue = async () => {
      // If the server can't be reached, the page itself shows that it's connecting.
      const response = await fetch(`/api/venues/${venueSlug}`).catch(
        () => null,
      );
      setIsMissing(response?.status === 404);
    };

    checkVenue();
  }, [venueSlug]);

  if (!isMissing) return <Outlet />;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="font-display text-3xl font-bold">Venue not found</h1>
      <p className="text-muted">
        Check the link, or scan the venue’s QR code again.
      </p>
    </main>
  );
};

export { RequireVenue };
