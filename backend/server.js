const express = require('express');
const cors = require('cors');
const db = require('../server/db');

const app = express();
app.use(cors({ origin: 'http://localhost:3000' }));


app.get('/test', (req, res) => {
    res.send('Server is working!');
});

const port = 5001;

// Get all songs
app.get('/api/songs', async (req, res) => {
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
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Could not load songs' });
    }
  });

  // Get a specific song by ID
app.get('/api/songs/:id', async (req, res) => {
    const songId = req.params.id;
    try {
      const [songs] = await db.query(`
        SELECT song.song_id, song.song_name, artist.artist_name,
            album.album_name, album.year_produced
        FROM song
        INNER JOIN album ON song.album_id = album.album_id
        INNER JOIN artist ON album.artist_id = artist.artist_id
        WHERE song.song_id = ?
      `, [songId]);
      res.json(songs);
    }
    catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Could not load song' });
    }
  });

// Find albums that contain a song that a user has rated $filter or more.
app.get('/api/albums/filter/:filter', async (req, res) => {
    const filter = req.params.filter;
    try {
      const [songs] = await db.query(`
        SELECT album_name, artist_name FROM album NATURAL JOIN 
        artist 
        WHERE album_id IN 
        (SELECT album_id 
            FROM song INNER JOIN rating ON
             song.song_id=rating.song_id INNER JOIN user ON 
             rating.posted_user=user.uid 
             WHERE rating.val >= ?
        );`,
		[filter]
      );
      res.json(songs);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Could not load filtered songs' });
    }
  });

  app.get('/api/songs/name/:name', async (req, res) => {
    const name = req.params.name;
    console.log(`Searching for songs with name: ${name}`);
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
        return songs;
      } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Could not load songs' });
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
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Could not load songs' });
    }
  });

app.listen(port, (error) => {
    if (error) throw error;
    console.log(`Server running at http://localhost:${port}/test`);
});

