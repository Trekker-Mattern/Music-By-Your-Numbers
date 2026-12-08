const db = require('../../server/db');

async function search(song, artist, album, year, avgRating, userId) {
  const groupBy = song.show
    ? { level: 'song', id: 'song.song_id', label: 'song.song_name' }
    : album.show
      ? { level: 'album', id: 'album.album_id', label: 'album.album_name' }
      : artist.show
        ? { level: 'artist', id: 'artist.artist_id', label: 'artist.artist_name' }
        : null;
  const selectFields = [
    `${groupBy ? groupBy.id : 'song.song_id'} AS _row_id`,
    `${groupBy ? `'${groupBy.level}'` : 'NULL'} AS _group_level`,
  ];
  const whereConditions = [];
  const values = [userId ?? null];
  const includeAvgRating = avgRating.show || avgRating.search;

  if (groupBy) {
    if (song.show) {
      selectFields.push("GROUP_CONCAT(DISTINCT song.song_name ORDER BY song.song_name SEPARATOR ', ') AS song_name");
    }
    if (artist.show) {
      selectFields.push("GROUP_CONCAT(DISTINCT artist.artist_name ORDER BY artist.artist_name SEPARATOR ', ') AS artist_name");
    }
    if (album.show) {
      selectFields.push("GROUP_CONCAT(DISTINCT album.album_name ORDER BY album.album_name SEPARATOR ', ') AS album_name");
    }
    if (year.show) {
      selectFields.push("GROUP_CONCAT(DISTINCT album.year_produced ORDER BY album.year_produced SEPARATOR ', ') AS year_produced");
    }
    if (avgRating.show) {
      selectFields.push('ROUND(AVG(song_avg.average_rating), 2) AS average_rating');
    }
    selectFields.push(
      'ROUND(AVG(my_rating.val), 2) AS my_rating',
      "GROUP_CONCAT(DISTINCT my_rating.rating_comment ORDER BY my_rating.rating_comment SEPARATOR '; ') AS my_rating_comment"
    );
  } else {
    selectFields.push(
      'my_rating.val AS my_rating',
      'my_rating.rating_comment AS my_rating_comment'
    );
    if (song.show) selectFields.push('song.song_name');
    if (artist.show) selectFields.push('artist.artist_name');
    if (album.show) selectFields.push('album.album_name');
    if (year.show) selectFields.push('album.year_produced');
    if (avgRating.show) selectFields.push('ROUND(song_avg.average_rating, 2) AS average_rating');
  }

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
  if (avgRating.search && !groupBy) {
    whereConditions.push('song_avg.average_rating >= ?');
    values.push(avgRating.value);
  }

  const whereClause = whereConditions.length
    ? `WHERE ${whereConditions.join(' AND ')}`
    : '';
  const groupByClause = groupBy ? `GROUP BY ${groupBy.id}` : '';
  const havingClause = avgRating.search && groupBy
    ? 'HAVING AVG(song_avg.average_rating) >= ?'
    : '';
  if (havingClause) values.push(avgRating.value);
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
    ${groupByClause}
    ${havingClause}
    ORDER BY ${groupBy ? `MIN(${groupBy.label}), ${groupBy.id}` : 'album.album_name, song.song_name, song.song_id'}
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
