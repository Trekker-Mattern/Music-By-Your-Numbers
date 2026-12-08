import { useEffect, useState } from 'react';
import './Import.css';

// Requests go to Express, which calls Spotify using the signed-in user's token.
const api = 'http://127.0.0.1:5001/api/spotify/playlists';

async function request(path = '', method = 'GET', signal) {
  // Include the session cookie and turn API errors into messages the page can display.
  const response = await fetch(api + path, { method, credentials: 'include', signal });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Spotify request failed.');
  return result;
}

export default function Import({ onSelectPlaylist }) {
  // link is what the user types, preview holds the latest Spotify response,
  // and playlists contains imports already saved in MySQL.
  const [link, setLink] = useState('');
  const [preview, setPreview] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  // busy disables the form while a preview or import request is running.
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Load the user's previous imports when this page opens.
  useEffect(() => {
    const controller = new AbortController();
    request('', 'GET', controller.signal)
      .then(setPlaylists)
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort(); // Cancel the request when leaving the page.
  }, []);

  async function previewPlaylist(event) {
    // Keep the browser on this page and clear results from the previous link.
    event.preventDefault();
    setPreview(null);
    setMessage('');
    setError('');
    let id;
    try {
      // Read the 22-character playlist ID from the URL path. Query parameters
      // on shared Spotify links are outside the path and can be ignored.
      const url = new URL(link.trim());
      id = url.pathname.match(/^\/playlist\/([A-Za-z0-9]{22})\/?$/)?.[1];
      if (url.origin !== 'https://open.spotify.com' || !id) throw new Error();
    } catch {
      setError('Paste a Spotify playlist link from open.spotify.com.');
      return;
    }

    setBusy(true);
    try {
      // Preview is a read request. The POST in importPlaylist is what saves data.
      setPreview(await request('/' + id + '/preview'));
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function importPlaylist() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const saved = await request('/' + preview.id + '/import', 'POST');
      // Replace any old entry for this playlist so reimporting it doesn't
      // add a duplicate to the list on this page.
      setPlaylists(previous => [
        ...previous.filter(playlist => playlist.playlist_id !== saved.playlist_id),
        { ...saved, spotify_playlist_id: preview.id },
      ]);
      setMessage('Imported ' + saved.imported + ' songs. You can rate them in the table below.');
      // App receives the saved playlist and opens its songs in the rating table.
      onSelectPlaylist(saved);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Import a Spotify playlist</h1>
      {/* This form controls the link entry and preview action. */}
      <form className="playlist-import-form" onSubmit={previewPlaylist}>
        <label htmlFor="spotify-playlist-link">Spotify playlist link</label>
        <div className="playlist-link-row">
          <input
            id="spotify-playlist-link"
            className="search-fields"
            autoComplete="off"
            type="url"
            required
            disabled={busy}
            value={link}
            onChange={(event) => {
              setLink(event.target.value);
              // A different link needs a new preview before it can be imported.
              setPreview(null);
              setMessage('');
            }}
          />
          <button type="submit" disabled={busy}>Preview playlist</button>
        </div>
      </form>
      {busy && <p role="status">Working with Spotify…</p>}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {/* Edit this block to change the track preview shown before saving. */}
      {preview && (
        <>
          <h2><a href={'https://open.spotify.com/playlist/' + preview.id}>{preview.name} on Spotify</a></h2>
          <p>{preview.tracks.length} unique songs available to import.</p>
          {preview.skipped > 0 && <p>Skipped {preview.skipped} unavailable or unsupported entries.</p>}
          <button type="button" disabled={busy || !preview.tracks.length} onClick={importPlaylist}>
            Import playlist
          </button>
          <ul style="list-style-type:none">
            {preview.tracks.map(track => (
              <li key={track.id}>
                <a href={'https://open.spotify.com/track/' + track.id}>{track.name}</a> — {track.artists}
              </li>
            ))}
          </ul>
        </>
      )}
      {/* Previously saved playlists can be selected without importing them again. */}
      {playlists.length > 0 && (
        <>
          <h2>Imported playlists</h2>
          <ul>
            {playlists.map(playlist => (
              <li key={playlist.playlist_id}>
                <button type="button" onClick={() => onSelectPlaylist(playlist)}>
                  Rate songs in {playlist.playlist_name}
                </button>{' '}
                <a href={'https://open.spotify.com/playlist/' + playlist.spotify_playlist_id}>Open in Spotify</a>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
