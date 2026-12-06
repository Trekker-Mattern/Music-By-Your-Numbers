const db = require('../../server/db');

async function search(song, artist, album, year, avgRating, userId) {
  const selectFields = [
    'song.song_id AS _row_id',
    'my_rating.val AS my_rating',
    'my_rating.rating_comment AS my_rating_comment',
  ];
  const whereConditions = [];
  const values = [userId ?? null];
  const includeAvgRating = avgRating.show || avgRating.search;

  if (song.show) selectFields.push('song.song_name');
  if (artist.show) selectFields.push('artist.artist_name');
  if (album.show) selectFields.push('album.album_name');
  if (year.show) selectFields.push('album.year_produced');
  if (avgRating.show) selectFields.push('song_avg.average_rating');

  if (song.search) {
    whereConditions.push('song.song_name LIKE ?');
    values.push(`%${song.value}%`);
  }
  if (artist.search) {
    whereConditions.push('artist.artist_name LIKE ?');
    values.push(`%${artist.value}%`);
  }
  if (album.search) {
    whereConditions.push('album.album_name LIKE ?');
    values.push(`%${album.value}%`);
  }
  if (year.search) {
    whereConditions.push('album.year_produced = ?');
    values.push(year.value);
  }
  if (avgRating.search) {
    whereConditions.push('song_avg.average_rating >= ?');
    values.push(avgRating.value);
  }

  const whereClause = whereConditions.length
    ? `WHERE ${whereConditions.join(' AND ')}`
    : '';
  const avgRatingJoin = includeAvgRating
    ? `LEFT JOIN (
         SELECT song_id, AVG(val) AS average_rating
         FROM rating
         GROUP BY song_id
       ) AS song_avg ON song_avg.song_id = song.song_id`
    : '';
  const query = `
    SELECT ${selectFields.join(', ')}
    FROM song
    INNER JOIN album ON song.album_id = album.album_id
    INNER JOIN artist ON album.artist_id = artist.artist_id
    ${avgRatingJoin}
    LEFT JOIN rating AS my_rating
      ON my_rating.song_id = song.song_id
     AND my_rating.posted_user = ?
    ${whereClause}
    ORDER BY album.album_name, song.song_name, song.song_id
  `;

  try {
    const [rows] = await db.query(query, values);
    return rows;
  } catch (error) {
    console.error('Error executing search query:', error);
    throw error;
  }
}

module.exports = { search };
