const {
  addSongRatingToDatabase,
  getSongById,
  getSongsByName,
} = require('../queries/songs');

module.exports = (app) => {
  app.get('/api/songs', async (req, res) => {
    const name = req.query.name;
    const playlistId = req.query.playlist === undefined ? null : Number(req.query.playlist);
    if (playlistId !== null && (!Number.isSafeInteger(playlistId) || playlistId < 1)) {
      return res.status(400).json({ error: 'Invalid playlist ID.' });
    }
    const id = req.query.id;

    if (id && playlistId === null) {
      console.log(`Searching for song with ID: ${id}`);
      await getSongById(id, res);
      return;
    }

    console.log(`Searching for songs with name: ${name}`);
    await getSongsByName(name, req.session?.userId, res, playlistId);
  });

  app.put('/api/songs/:songId/rating', async (req, res) => {
    await addSongRatingToDatabase(
      req.params.songId,
      req.body,
      req.session?.userId,
      res
    );
  });
};
