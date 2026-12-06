const db = require('../server/db');
const { frontendOrigin } = require('./config');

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

/** 
 * sends get request to spotify api, returns an object with playlist id, name, tracks array, and skipped count
 * A skipped track is one that is local, missing required fields, or has an invalid spotify id
 * @returns {Promise<{id: string, name: string, tracks: Array, skipped: number}>}
 */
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

/**
 * Limits the length of a name to 255 characters.
 * @param {string} name - The name to limit.
 * @returns {string} The limited name.
 */
function limitName(name) {
  return Array.from(name).slice(0, 255).join('');
}

/**
 * Saves an imported Spotify playlist to the database.
 * @param {*} playlist - The playlist to save.
 * @param {*} userId - The ID of the user who owns the playlist.
 * @returns {Promise<number>} A promise that resolves to the ID of the saved playlist.
 */
async function savePlaylist(playlist, userId) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    // Create playlist entry 
    const created_playlist = await createPlaylist(connection, playlist, userId);
    
    const [tracks] = await preparePlaylistForImport(playlist, connection, created_playlist);

    for (const track of tracks) {
      if (!track) continue;
      const artist = await createArtist(connection, track);
      const year = Number(track.album.release_date?.slice(0, 4));
      const album = await createAlbum(connection, track, artist.insertId);
      const song = await createSong(connection, track, album.insertId, artist.insertId);
      await createPlaylistSong(connection, created_playlist, song);
      
    }
    await connection.commit();
    return created_playlist.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}



async function preparePlaylistForImport(playlist, connection, created_playlist){
  // Replace the membership in the same transaction; song IDs and ratings survive.
    await connection.execute('DELETE FROM playlist_songs WHERE playlist_id = ?', [created_playlist.insertId]);

    // Lock shared catalog entries in a consistent order during overlapping imports.
    const tracks = [...playlist.tracks].sort((a, b) => (
      a.artists[0].name.localeCompare(b.artists[0].name) || a.id.localeCompare(b.id)
    ));
    return [tracks];
}

async function createPlaylist(connection, playlist, userId) {
  const [saved] = await connection.execute(
      `INSERT INTO playlist (playlist_name, spotify_playlist_id, imported_by)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE playlist_id = LAST_INSERT_ID(playlist_id), playlist_name = ?`,
      [limitName(playlist.name), playlist.id, userId, limitName(playlist.name)],
    );
  return saved;
}

async function createArtist(connection, track) {
  const [artist] = await connection.execute(
    `INSERT INTO artist (artist_name) VALUES (?)
      ON DUPLICATE KEY UPDATE artist_id = LAST_INSERT_ID(artist_id)`,
    [limitName(track.artists[0].name)],
  );
  return artist;
}

async function createAlbum(connection, track, artistId) {
  const year = Number(track.album.release_date?.slice(0, 4));
  const [album] = await connection.execute(
    `INSERT INTO album (artist_id, song_count, year_produced, album_name, spotify_album_id)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE album_id = LAST_INSERT_ID(album_id)`,
    [artistId, track.album.total_tracks || 1, year >= 1901 && year <= 2027 ? year : null,
      limitName(track.album.name), track.album.id],
  );
  return album;
}

async function createSong(connection, track, albumId, artistId) {
  const [song] = await connection.execute(
    `INSERT INTO song (song_name, album_id, artist_id, duration_seconds, spotify_track_id)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE song_id = LAST_INSERT_ID(song_id)`,
    [limitName(track.name), albumId, artistId,
      track.duration_ms > 0 ? Math.max(1, Math.round(track.duration_ms / 1000)) : null, track.id],
  );
  return song;
}

async function createPlaylistSong(connection, playlist, song){
  if (!playlist.insertId || !song.insertId) { 
    const error = new Error('Missing playlist or song ID for playlist_songs entry.');
    error.status = 500;
    throw error;
  }

  const [playlist_song] = await connection.execute(
    'INSERT INTO playlist_songs (playlist_id, song_id) VALUES (?, ?)',
    [playlist.insertId, song.insertId],
  );
  return playlist_song;
}
module.exports = {frontendOrigin, createPlaylist, createArtist, createAlbum, createSong, createPlaylistSong, loadPlaylist, getSpotify, limitName, savePlaylist};
