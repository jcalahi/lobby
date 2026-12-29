import { useParams } from 'react-router';

/** The venue in the URL, e.g. "riverside" for /riverside/admin. */
const useVenueSlug = () => useParams().venueSlug as string;

export { useVenueSlug };
