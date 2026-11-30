import { useEffect, useState } from 'react';

function App() {
  const [songs, setSongs] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadSongs() {
      try {
        const response = await fetch('http://localhost:5001/api/songs');

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        setSongs(await response.json());
      } catch (error) {
        setError(error.message);
      }
    }

    loadSongs();
  }, []);

  return (
    <main>
      <h1>Songs</h1>
      {error && <p role="alert">Could not load songs. {error}</p>}
      {!error && songs === null && <p>Loading songs…</p>}
      {songs?.length === 0 && <p>No songs found.</p>}
      {songs?.length > 0 && (
        <table>
          <thead>
            <tr>
              <th scope="col">Song</th>
              <th scope="col">Artist</th>
              <th scope="col">Album</th>
              <th scope="col">Year</th>
            </tr>
          </thead>
          <tbody>
            {songs.map((song) => (
              <tr key={song.song_id}>
                <td>{song.song_name}</td>
                <td>{song.artist_name}</td>
                <td>{song.album_name}</td>
                <td>{song.year_produced}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

export default App;
