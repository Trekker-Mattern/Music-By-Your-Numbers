
const db = require('../../server/db');

async function getSongsByName(name, userId, res) {
  res.set('Cache-Control', 'no-store');
  if (!name) {
    try {
      const [songs] = await db.query(`
        SELECT song.song_id, song.song_name, artist.artist_name,
               album.album_name, album.year_produced, rating.val AS my_rating,
               rating.rating_comment AS my_rating_comment
        FROM song
        INNER JOIN album ON song.album_id = album.album_id
        INNER JOIN artist ON album.artist_id = artist.artist_id
        LEFT JOIN rating ON rating.song_id = song.song_id
          AND rating.posted_user = ?
        ORDER BY album.album_name, song.song_name
      `, [userId ?? null]);
      res.json(songs);
      return;
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Could not load songs' });
    }
  }

  try {
    const [songs] = await db.query(`
      SELECT song.song_id, song.song_name, artist.artist_name,
             album.album_name, album.year_produced, rating.val AS my_rating,
             rating.rating_comment AS my_rating_comment
      FROM song
      INNER JOIN album ON song.album_id = album.album_id
      INNER JOIN artist ON album.artist_id = artist.artist_id
      LEFT JOIN rating ON rating.song_id = song.song_id
        AND rating.posted_user = ?
      WHERE song.song_name LIKE ?
      ORDER BY song.song_name, song.song_id
    `, [userId ?? null, `%${name}%`]);
    res.json(songs);
    return;
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not load songs' });
    return;
  }

}

async function getSongById(id, res) {
  id = parseInt(id);
  if (isNaN(id) || id <= 0 || !Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid song ID' });
    return;
  }




  try {
    const [songs] = await db.query(`
      SELECT song.song_name, artist.artist_name,
              album.album_name, album.year_produced
      FROM song
      INNER JOIN album ON song.album_id = album.album_id
      INNER JOIN artist ON album.artist_id = artist.artist_id
      WHERE song.song_id = ?
      ORDER BY song.song_name
    `, [id]);
    res.json(songs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not load song' });
  }
}

async function addSongRatingToDatabase(songIdValue, body, userId, res) {
  if (!Number.isInteger(userId)) {
    return res.status(401).json({ error: 'Sign in to rate songs.' });
  }

  const songId = Number(songIdValue);
  const score = body?.score;
  const comment = body?.comment;
  const hasComment = comment !== undefined;

  if (!Number.isSafeInteger(songId) || songId <= 0) {
    return res.status(400).json({ error: 'Invalid song ID.' });
  }

  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return res.status(400).json({ error: 'Choose a whole number from 1 to 5.' });
  }

  if (hasComment && (typeof comment !== 'string' || [...comment].length > 100)) {
    return res.status(400).json({ error: 'Enter a comment of 100 characters or fewer.' });
  }

  const savedComment = hasComment ? comment.trim() || null : null;

  try {
    await db.execute(
      `INSERT INTO rating (posted_user, song_id, val, rating_comment)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE val = ?,
         rating_comment = IF(?, ?, rating_comment)`,
      [userId, songId, score, savedComment, score, hasComment, savedComment]
    );

    res.json({
      song_id: songId,
      score,
      ...(hasComment && { comment: savedComment }),
    });
  } catch (error) {
    console.error('Rating save failed:', error.code);
    res.status(500).json({ error: 'Could not save rating.' });
  }

}
module.exports = {
  getSongsByName,
  getSongById,
  addSongRatingToDatabase,
};
