const {
  getAlbumsByMinAvgRating,
  getAlbumsByMinRating,
  getAlbumsByName,
} = require('../queries/albums');

module.exports = (app) => {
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
};
