const express = require('express');
const cors = require('cors');
const db = require('../server/db');
const registerSpotifyAuth = require('./spotify-auth');

const app = express();
const frontendOrigin = new URL(process.env.FRONTEND_ORIGIN || 'http://127.0.0.1:3000').origin;
const port = 5001;

app.use(cors({
    origin: [frontendOrigin, 'http://localhost:3000'],
    credentials: true,
}));
registerSpotifyAuth(app, frontendOrigin);
app.use(express.json());

app.get('/api/me', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!Number.isInteger(req.session?.userId)) return res.sendStatus(401);
    const [users] = await db.execute(
        'SELECT uid, name FROM user WHERE uid = ?',
        [req.session.userId]
    );
    if (!users.length) return res.sendStatus(401);
    res.json(users[0]);
});require('./routes/song_routes')(app);
require('./routes/album_routes')(app);

// Test route to check if the server is working
app.get('/test', (req, res) => {
  res.send('Server is working!');
});

const port = 5001;

app.get('/api/songs', async (req, res) => {
    res.set('Cache-Control', 'no-store');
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
      `, [req.session?.userId ?? null]);
      res.json(songs);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Could not load songs' });
    }
  });

app.put('/api/songs/:songId/rating', async (req, res) => {
  const userId = req.session?.userId;
  if (!Number.isInteger(userId)) {
    return res.status(401).json({ error: 'Sign in to rate songs.' });
  }

  const songId = Number(req.params.songId);
  const score = req.body?.score;
  const comment = req.body?.comment;
  const hasComment = comment !== undefined;

  if (!Number.isSafeInteger(songId) || songId < 0) {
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
});

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Server running at http://localhost:${port}/test`);
});


module.exports = { app };
