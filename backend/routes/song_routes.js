const { getSongById, getSongsByName } = require('../queries/songs');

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
    await getSongsByName(name, res);
  });
};
