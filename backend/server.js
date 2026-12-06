const express = require('express');
const cors = require('cors');
const db = require('../server/db');
const { frontendOrigin } = require('./config');
const registerSpotifyAuth = require('./spotify-auth');
const registerSpotifyImport = require('./routes/playlist_routes');

const app = express();
const port = 5001;

app.use(cors({
    origin: [frontendOrigin, 'http://localhost:3000'],
    credentials: true,
}));
registerSpotifyAuth(app);
app.use(express.json());
registerSpotifyImport(app);


require('./routes/api_me')(app);
require('./routes/song_routes')(app);
require('./routes/album_routes')(app);

// Test route to check if the server is working
app.get('/test', (req, res) => {
  res.send('Server is working!');
});



app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Server running at http://localhost:${port}/test`);
});


module.exports = { app };
