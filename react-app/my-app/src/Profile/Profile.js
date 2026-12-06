import { useEffect, useState } from 'react';

// Express handles Spotify sign-in and keeps the user's session.
// Use the same hostname in the browser so the session cookie reaches Express.
const apiOrigin = 'http://127.0.0.1:5001';

export default function Profile({ children }) {
  // user holds the profile returned by Express. After loading finishes,
  // null means there is no signed-in profile to display.
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(() => {
    // The Spotify callback adds this query parameter if sign-in didn't finish.
    const status = new URLSearchParams(window.location.search).get('spotify');
    if (status === 'failed') return 'Spotify sign-in failed. Please try again.';
    if (status === 'cancelled') return 'Spotify sign-in was cancelled.';
    return '';
  });

  // Check the session when Profile mounts, including after a page refresh.
  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const response = await fetch(apiOrigin + '/api/me', {
          // Send the browser's session cookie with the request.
          credentials: 'include',
          signal: controller.signal,
        });
        if (response.status === 401) return; // A signed-out visitor can still view this page.
        if (!response.ok) throw new Error();
        setUser(await response.json());
      } catch {
        if (!controller.signal.aborted) setError('Could not load your profile.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadProfile();
    // Cancel the request if the user navigates away before it finishes.
    return () => controller.abort();
  }, []);

  async function signOut() {
    try {
      const response = await fetch(apiOrigin + '/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error();
      // Express ended the session. Clear the profile to show Connect Spotify again.
      setUser(null);
      setError('');
    } catch {
      setError('Could not sign out. Please try again.');
    }
  }

  return (
    <section>
      <h2>Profile Sign-In</h2>   
      {/* Edit this section to change how loading, signed-in, and signed-out states look. */}
      {error && <p role="alert">{error}</p>}
      {loading && <p>Loading profile…</p>}
      {!loading && (user ? (
        <>
          <p>Signed in as {user.name}</p>
          <button type="button" onClick={signOut}>Sign out</button>
          {children}
        </>
      ) : (
        // A link lets the browser follow Express's redirect to Spotify.
        <a href={apiOrigin + '/auth/spotify/login'}>Connect Spotify</a>
      ))}
  
    </section>
  );
}
