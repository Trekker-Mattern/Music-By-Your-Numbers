
const db = require('../../server/db');

async function getAlbumsByName(name, res) {
  if (!name) {
    try {
      const [albums] = await db.query(`
        SELECT album.album_id, album.album_name, artist.artist_name, album.year_produced
        FROM album
        INNER JOIN artist ON album.artist_id = artist.artist_id
        ORDER BY album.album_name, album.year_produced
      `);
      res.json(albums);
      return;
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Could not load albums' });
      return;
    }
  }

  try {
    const [albums] = await db.query(`
        SELECT album.album_id, album.album_name, artist.artist_name, album.year_produced
        FROM album
        INNER JOIN artist ON album.artist_id = artist.artist_id
        WHERE album.album_name LIKE ?
        ORDER BY album.album_name, album.year_produced
      `, [`%${name}%`]);
    res.json(albums);
    return;
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not load albums' });
    return;
  }
}

async function getAlbumsByMinRating(min_rating, res) {
    try {
      const [albums] = await db.query(`
        SELECT album_name, artist_name FROM album NATURAL JOIN 
        artist 
        WHERE album_id IN 
        (SELECT album_id 
            FROM song INNER JOIN rating ON
             song.song_id=rating.song_id INNER JOIN user ON 
             rating.posted_user=user.uid 
             WHERE rating.val >= ?
        );`,
		[min_rating]
      );
      res.json(albums);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Could not load filtered albums' });
    }
}
async function getAlbumsByMinAvgRating(min_avg_rating, res) {
  try {
      const [albums] = await db.query(`
        SELECT album_name, artist_name, avg(rating.val) 
        FROM album 
        INNER JOIN artist ON artist.artist_id=album.artist_id 
        INNER JOIN song ON song.album_id = album.album_id 
        INNER JOIN rating ON rating.song_id=song.song_id 
        GROUP BY album.album_name, artist.artist_name 
        HAVING avg(rating.val) >= ?;
      `, [min_avg_rating]);
      res.json(albums);
  } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Could not load filtered albums' });
  }
}


module.exports = {
  getAlbumsByName,
  getAlbumsByMinRating,
  getAlbumsByMinAvgRating
};