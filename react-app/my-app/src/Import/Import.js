import { useEffect, useState } from 'react';

const api = 'http://127.0.0.1:5001/api/spotify/playlists';

async function request(path = '', method = 'GET', signal) {
  const response = await fetch(api + path, { method, credentials: 'include', signal });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Spotify request failed.');
  return result;
}

export default function Import({ onSelectPlaylist }) {
  const [link, setLink] = useState('');
  const [preview, setPreview] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    request('', 'GET', controller.signal)
      .then(setPlaylists)
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, []);

  async function previewPlaylist(event) {
    event.preventDefault();
    setPreview(null);
    setMessage('');
    setError('');
    let id;
    try {
      const url = new URL(link.trim());
      id = url.pathname.match(/^\/playlist\/([A-Za-z0-9]{22})\/?$/)?.[1];
      if (url.origin !== 'https://open.spotify.com' || !id) throw new Error();
    } catch {
      setError('Paste a Spotify playlist link from open.spotify.com.');
      return;
    }

    setBusy(true);
    try {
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
      setPlaylists(previous => [
        ...previous.filter(playlist => playlist.playlist_id !== saved.playlist_id),
        { ...saved, spotify_playlist_id: preview.id },
      ]);
      setMessage('Imported ' + saved.imported + ' songs. You can rate them in the table below.');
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
      <form onSubmit={previewPlaylist}>
        <label htmlFor="spotify-playlist-link">Spotify playlist link</label>{' '}
        <input
          id="spotify-playlist-link"
          type="url"
          required
          disabled={busy}
          value={link}
          onChange={(event) => {
            setLink(event.target.value);
            setPreview(null);
            setMessage('');
          }}
        />{' '}
        <button type="submit" disabled={busy}>Preview playlist</button>
      </form>
      {busy && <p role="status">Working with Spotify…</p>}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {preview && (
        <>
          <h2><a href={'https://open.spotify.com/playlist/' + preview.id}>{preview.name} on Spotify</a></h2>
          <p>{preview.tracks.length} unique songs available to import.</p>
          {preview.skipped > 0 && <p>Skipped {preview.skipped} unavailable or unsupported entries.</p>}
          <button type="button" disabled={busy || !preview.tracks.length} onClick={importPlaylist}>
            Import playlist
          </button>
          <ul>
            {preview.tracks.map(track => (
              <li key={track.id}>
                <a href={'https://open.spotify.com/track/' + track.id}>{track.name}</a> — {track.artists}
              </li>
            ))}
          </ul>
        </>
      )}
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
