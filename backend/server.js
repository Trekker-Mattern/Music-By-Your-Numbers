const express = require('express');
const cors = require('cors');
const app = express();
const port = 5001;

app.use(cors({ origin: 'http://localhost:3000' }));
require('./routes/song_routes')(app);
require('./routes/album_routes')(app);

// Test route to check if the server is working
app.get('/test', (req, res) => {
  res.send('Server is working!');
});

// Start the server
app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Server running at http://localhost:${port}/test`);
});


module.exports = { app };
