
const db = require('../../server/db');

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

module.exports = {
  getSongsByName,
  getSongById
};
