const db = require('../../server/db');

module.exports = (app) => {
  app.get('/api/me', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!Number.isInteger(req.session?.userId)) return res.sendStatus(401);
    const [users] = await db.execute(
        'SELECT uid, name FROM user WHERE uid = ?',
        [req.session.userId]
    );
    if (!users.length) return res.sendStatus(401);
    res.json(users[0]);
  });

  app.get('/api/me/ratings', async (req, res) => {
    res.set('Cache-Control', 'no-store');
  
    const userId = req.session?.userId;
    if (!Number.isInteger(userId)) {
      return res.status(401).json({ error: 'Sign in to see your ratings.' });
    }
  
    try {
      const [ratings] = await db.execute(
        `SELECT song.song_id, song.song_name, artist.artist_name,
                rating.val AS score, rating.rating_comment AS comment
         FROM rating
         INNER JOIN song ON song.song_id = rating.song_id
         INNER JOIN artist ON artist.artist_id = song.artist_id
         WHERE rating.posted_user = ?
         ORDER BY rating.val DESC, song.song_name ASC, song.song_id ASC`,
        [userId]
      );
  
      res.json(ratings);
    } catch (error) {
      console.error('Could not load ratings:', error.code);
      res.status(500).json({ error: 'Could not load your ratings.' });
    }
  });

};