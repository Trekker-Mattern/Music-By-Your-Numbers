const db = require('../server/db');

const spotifyId = /^[A-Za-z0-9]{22}$/;

async function getSpotify(path, accessToken) {
  const response = await fetch('https://api.spotify.com/v1/' + path, {
    headers: { Authorization: 'Bearer ' + accessToken },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const messages = {
      401: 'Reconnect Spotify to import playlists.',
      403: 'Choose a playlist you own or collaborate on, and check your Spotify permissions.',
      404: 'Spotify could not find that playlist.',
      429: 'Spotify is receiving too many requests. Try again shortly.',
    };
    const error = new Error(messages[response.status] || 'Spotify could not load the playlist.');
    error.status = messages[response.status] ? response.status : 502;
    throw error;
  }

  return response.json();
}

async function loadPlaylist(id, accessToken) {
  const playlist = await getSpotify('playlists/' + id + '?fields=id,name', accessToken);
  const tracks = new Map();
  let skipped = 0;
  let offset = 0;
  let page;

  do {
    page = await getSpotify('playlists/' + id + '/items?limit=50&offset=' + offset, accessToken);

    for (const entry of page.items) {
      const track = entry?.item ?? entry?.track;
      if (entry?.is_local || track?.is_local || track?.type !== 'track'
        || !spotifyId.test(track.id || '') || !spotifyId.test(track.album?.id || '')
        || !track.name || !track.album.name || !track.artists?.[0]?.name) {
        skipped++;
        continue;
      }
      tracks.set(track.id, track);
    }

    offset += page.items.length;
  } while (page.next && page.items.length);

  return { id, name: playlist.name, tracks: [...tracks.values()], skipped };
}

function limitName(name) {
  return Array.from(name).slice(0, 255).join('');
}

async function savePlaylist(playlist, userId) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    // Create playlist entry 
    const [saved] = await connection.execute(
      `INSERT INTO playlist (playlist_name, spotify_playlist_id, imported_by)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE playlist_id = LAST_INSERT_ID(playlist_id), playlist_name = ?`,
      [limitName(playlist.name), playlist.id, userId, limitName(playlist.name)],
    );

    // Replace the membership in the same transaction; song IDs and ratings survive.
    await connection.execute('DELETE FROM playlist_songs WHERE playlist_id = ?', [saved.insertId]);

    // Lock shared catalog entries in a consistent order during overlapping imports.
    const tracks = [...playlist.tracks].sort((a, b) => (
      a.artists[0].name.localeCompare(b.artists[0].name) || a.id.localeCompare(b.id)
    ));
    for (const track of tracks) {
      const [artist] = await connection.execute(
        `INSERT INTO artist (artist_name) VALUES (?)
         ON DUPLICATE KEY UPDATE artist_id = LAST_INSERT_ID(artist_id)`,
        [limitName(track.artists[0].name)],
      );
      const year = Number(track.album.release_date?.slice(0, 4));
      const [album] = await connection.execute(
        `INSERT INTO album (artist_id, song_count, year_produced, album_name, spotify_album_id)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE album_id = LAST_INSERT_ID(album_id)`,
        [artist.insertId, track.album.total_tracks || 1, year >= 1901 && year <= 2027 ? year : null,
          limitName(track.album.name), track.album.id],
      );
      const [song] = await connection.execute(
        `INSERT INTO song (song_name, album_id, artist_id, duration_seconds, spotify_track_id)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE song_id = LAST_INSERT_ID(song_id)`,
        [limitName(track.name), album.insertId, artist.insertId,
          track.duration_ms > 0 ? Math.max(1, Math.round(track.duration_ms / 1000)) : null, track.id],
      );
      await connection.execute(
        'INSERT INTO playlist_songs (playlist_id, song_id) VALUES (?, ?)',
        [saved.insertId, song.insertId],
      );
    }
    await connection.commit();
    return saved.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function registerSpotifyImport(app, frontendOrigin) {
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
      const playlist = await loadPlaylist(id, spotifyAccessToken);
      if (importing) {
        if (!playlist.tracks.length) return res.status(400).json({ error: 'This playlist has no importable songs.' });
        const playlistId = await savePlaylist(playlist, userId);
        return res.json({ playlist_id: playlistId, playlist_name: playlist.name, imported: playlist.tracks.length });
      }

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
      if (error.status) return res.status(error.status).json({ error: error.message });
      console.error('Spotify playlist request failed:', error.code || error.name);
      res.status(502).json({ error: 'Could not load or save this Spotify playlist.' });
    }
  }

  app.get(path + '/preview', handlePlaylist);
  app.post(path + '/import', handlePlaylist);
}

module.exports = registerSpotifyImport;
