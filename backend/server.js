const express = require('express');
const cors = require('cors');
const db = require('../server/db');

const app = express();
const port = 5001;
app.use(cors({ origin: 'http://localhost:3000' }));

// Test route to check if the server is working
app.get('/test', (req, res) => {
    res.send('Server is working!');
});


// Songs Router
app.get('/api/songs', async (req, res) => {
  const name = req.query.name;
  const id = req.query.id;

  if (id) {
    console.log(`Searching for song with ID: ${id}`);
    await getSongById(id, res);
    return;
  }

  console.log(`Searching for songs with name: ${name}`);
  await getSongsByName(name, res);
  
});

app.get('/api/albums', async (req, res) => {
  const name = req.query.name;
  const min_avg_rating = req.query.min_avg_rating;
  const min_rating = req.query.min_rating;
  if (name) {
    await getAlbumsByName(name, res);
    return;
  }
  if (min_avg_rating) {
    await getAlbumsByMinAvgRating(min_avg_rating, res);
    return;
  }
  if (min_rating) {
    await getAlbumsByMinRating(min_rating, res);
    return;
  }
  await getAlbumsByName(null, res);
});

// Start the server
app.listen(port, (error) => {
    if (error) throw error;
    console.log(`Server running at http://localhost:${port}/test`);
});

async function getSongsByName(name, res){
  if (!name) {
    try {
      const [songs] = await db.query(`
        SELECT song.song_id, song.song_name, artist.artist_name,
              album.album_name, album.year_produced
        FROM song
        INNER JOIN album ON song.album_id = album.album_id
        INNER JOIN artist ON album.artist_id = artist.artist_id
        ORDER BY song.song_name, song.song_id
      `);
      res.json(songs);
      return;
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Could not load songs' });
      return;
    }
  }

  try {
    const [songs] = await db.query(`
      SELECT song.song_id, song.song_name, artist.artist_name,
              album.album_name, album.year_produced
      FROM song
      INNER JOIN album ON song.album_id = album.album_id
      INNER JOIN artist ON album.artist_id = artist.artist_id
      WHERE song.song_name LIKE ?
      ORDER BY song.song_name, song.song_id
    `, [`%${name}%`]);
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