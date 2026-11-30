import './App.css';
import NavBar from './NavBar/NavBar';
import Home from './Home/Home';
import Search from './Search/Search';
import Import from './Import/Import';
import Profile from './Profile/Profile';
import { useEffect, useState } from 'react';

export const states = {
    HOME: 'HOME',
    SEARCH: 'SEARCH',
    IMPORT: 'IMPORT',
    PROFILE: 'PROFILE',
  };
export let currentState = states.HOME;


function App() {

  const [currentState, setCurrentState] = useState(states.HOME);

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

    // Determine which page to display
    function renderPage() {

        switch(currentState) {

            case states.HOME:
                return <Home />;
            case states.SEARCH:
                return <Search />;
            case states.IMPORT:
                return <Import />;
            case states.PROFILE:
                return <Profile />;

            default:
                return <Home />;
        }
    }
  
  return (
    <>
    <div className="App">
      <NavBar changeState={setCurrentState} />
      {renderPage()}
      <header className="App-header"></header>
    </div>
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
    </>


  );
}

export default App;
