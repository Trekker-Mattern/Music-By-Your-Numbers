const {
  addSongRatingToDatabase,
  getSongById,
  getSongsByName,
} = require('../queries/songs');

module.exports = (app) => {
  app.get('/api/songs', async (req, res) => {
    const name = req.query.name;
    const id = req.query.id;

    if (id) {
      console.log(`Searching for song with ID: ${id}`);
      await getSongById(id, res);
      return;
    }

    console.log(`Searching for songs with name: ${name}`);
    await getSongsByName(name, req.session?.userId, res);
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
