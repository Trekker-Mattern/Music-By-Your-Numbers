const db = require('../../server/db');
const { loadPlaylist, savePlaylist } = require('../spotify-import');
const { frontendOrigin } = require('../config');

const spotifyId = /^[A-Za-z0-9]{22}$/;

function registerSpotifyImport(app) {
  const path = '/api/spotify/playlists/:playlistId';

  app.get('/api/spotify/playlists', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const userId = req.session?.userId;
    if (!Number.isInteger(userId)) return res.status(401).json({ error: 'Connect Spotify to import playlists.' });
    const [playlists] = await db.execute(
      'SELECT playlist_id, playlist_name, spotify_playlist_id FROM playlist WHERE imported_by = ? ORDER BY playlist_name',
      [userId],
    );
    res.json(playlists);
  });

  

  app.get(path + '/preview', (req, res) => handlePlaylist(req, res));
  app.post(path + '/import', (req, res) => handlePlaylist(req, res));
}


async function handlePlaylist(req, res) {
  res.set('Cache-Control', 'no-store');
  const { userId, spotifyAccessToken } = req.session ?? {};
  const id = req.params.playlistId;
  const importing = req.method === 'POST';

  if (!Number.isInteger(userId) || !spotifyAccessToken) {
    return res.status(401).json({ error: 'Reconnect Spotify to import playlists.' });
  }
  if (!spotifyId.test(id)) return res.status(400).json({ error: 'Enter a valid Spotify playlist link.' });
  if (importing && req.get('origin') !== frontendOrigin) return res.sendStatus(403);

  try {
      // Load the playlist from Spotify, then save it to the database if requested.
    const playlist = await loadPlaylist(id, spotifyAccessToken);

    if (importing) {
      if (!playlist.tracks.length) return res.status(400).json({ error: 'This playlist has no importable songs.' });
      if (!userId) return res.status(400).json({ error: 'User ID is required.' });
      const playlistId = await savePlaylist(playlist, userId);
      return res.json({ playlist_id: playlistId, playlist_name: playlist.name, imported: playlist.tracks.length });

    }

    // Actual JSON response for GET requests
    res.json({
      id,
      name: playlist.name,
      skipped: playlist.skipped,
      tracks: playlist.tracks.map(track => ({
        id: track.id,
        name: track.name,
        artists: track.artists.map(artist => artist.name).join(', '),
      })),
    });
  } catch (error) {
      console.error('Spotify playlist request failed:', error);

      if (error.status) {
        return res.status(error.status).json({ error: error.message });
      }

      res.status(502).json({ error: 'Could not load or save this Spotify playlist.' });
  }
}

module.exports = registerSpotifyImport;