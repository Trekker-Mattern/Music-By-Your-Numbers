const express = require('express');
const cors = require('cors');
const db = require('../server/db');

const app = express();
app.use(cors({ origin: 'http://localhost:3000' }));


app.get('/test', (req, res) => {
    res.send('Server is working!');
});

const port = 5001;

app.get('/api/songs', async (req, res) => {
    try {
      const [songs] = await db.query(`
        SELECT song.song_id, song.song_name, artist.artist_name,
               album.album_name, album.year_produced
        FROM song
        INNER JOIN album ON song.album_id = album.album_id
        INNER JOIN artist ON album.artist_id = artist.artist_id
        ORDER BY album.album_name, song.song_name
      `);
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

