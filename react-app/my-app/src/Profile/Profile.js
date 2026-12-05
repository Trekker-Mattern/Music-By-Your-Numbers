import { useEffect, useState } from 'react';

const apiOrigin = 'http://127.0.0.1:5001';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(() => {
    const status = new URLSearchParams(window.location.search).get('spotify');
    if (status === 'failed') return 'Spotify sign-in failed. Please try again.';
    if (status === 'cancelled') return 'Spotify sign-in was cancelled.';
    return '';
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const response = await fetch(apiOrigin + '/api/me', {
          credentials: 'include',
          signal: controller.signal,
        });
        if (response.status === 401) return;
        if (!response.ok) throw new Error();
        setUser(await response.json());
      } catch {
        if (!controller.signal.aborted) setError('Could not load your profile.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadProfile();
    return () => controller.abort();
  }, []);

  async function signOut() {
    try {
      const response = await fetch(apiOrigin + '/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error();
      setUser(null);
      setError('');
    } catch {
      setError('Could not sign out. Please try again.');
    }
  }

  return (
    <section>
      <h1>Profile</h1>
      {error && <p role="alert">{error}</p>}
      {loading && <p>Loading profile…</p>}
      {!loading && (user ? (
        <>
          <p>Signed in as {user.name}</p>
          <button type="button" onClick={signOut}>Sign out</button>
        </>
      ) : (
        <a href={apiOrigin + '/auth/spotify/login'}>Connect Spotify</a>
      ))}
    </section>
  );
}
