import {
  useEffect,
  useId,
  useState,
  type ChangeEvent,
  type SubmitEvent,
} from 'react';
import { Outlet } from 'react-router';
import { send } from '../../lib/api';
import { VENUE_SLUG } from '../../lib/venue';

/** Shows the admin pages once this device is signed in, and a password form until then. */
const RequireSignIn = () => {
  // Undefined while checking.
  const [isSignedIn, setIsSignedIn] = useState<boolean>();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const passwordId = useId();

  useEffect(() => {
    const checkSignIn = async () => {
      try {
        await send('GET', '/admin/me');
        setIsSignedIn(true);
      } catch {
        setIsSignedIn(false);
      }
    };

    checkSignIn();
  }, []);

  const handlePasswordChange = (e: ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    try {
      await send('POST', '/admin/login', { slug: VENUE_SLUG, password });
      setIsSignedIn(true);
    } catch (error) {
      setError((error as Error).message);
    }
  };

  if (isSignedIn === undefined) return null;
  if (isSignedIn) return <Outlet />;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-4 py-6">
      <h1 className="font-display text-3xl font-bold">Admin sign-in</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label htmlFor={passwordId} className="text-sm font-semibold">
          Password
        </label>
        <input
          className="h-12 rounded-xl border border-field bg-surface px-3.5 text-base text-ink focus:border-ink focus:outline-none"
          type="password"
          autoComplete="current-password"
          value={password}
          id={passwordId}
          onChange={handlePasswordChange}
        />
        {error && (
          <p role="alert" className="text-sm font-semibold">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={!password}
          className="h-14 rounded-2xl bg-ball font-display text-lg font-bold text-ink disabled:opacity-40 enabled:cursor-pointer"
        >
          Sign in
        </button>
      </form>
      <p className="text-sm text-muted">
        This device stays signed in for 30 days.
      </p>
    </main>
  );
};

export { RequireSignIn };
