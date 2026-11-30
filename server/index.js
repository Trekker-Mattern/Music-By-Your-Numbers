const db = require('./db');

async function checkDatabase() {
  try {
    const [connectionTest] = await db.query('SELECT 1 AS connected');
    console.log(connectionTest[0]);

    const [songs] = await db.query('SELECT song_name FROM song LIMIT 5');
    console.table(songs);
  } finally {
    await db.end();
  }
}

checkDatabase().catch((error) => {
  console.error(error.code, error.message);
  process.exitCode = 1;
});