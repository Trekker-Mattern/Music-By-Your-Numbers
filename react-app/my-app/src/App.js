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

  const [currentState, setCurrentState] = useState(
    window.location.hash === '#profile' ? states.PROFILE : states.HOME
  );

  const [songs, setSongs] = useState(null);
  const [error, setError] = useState('');
  const [commentDrafts, setCommentDrafts] = useState({});
  const [savingRatings, setSavingRatings] = useState({});

  useEffect(() => {
    async function loadSongs() {
      try {
        const response = await fetch('http://127.0.0.1:5001/api/songs', {
          credentials: 'include',
        });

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
  
  const [ratingError, setRatingError] = useState('');

  async function saveRating(songId, score, comment) {
    setRatingError('');
    setSavingRatings((previous) => ({ ...previous, [songId]: true }));

    try {
      const response = await fetch(
        `http://127.0.0.1:5001/api/songs/${songId}/rating`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ score, comment }),
        }
      );

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Could not save rating.');
      }

      setSongs((previous) => previous.map((song) => (
        song.song_id === songId
          ? {
              ...song,
              my_rating: result.score,
              my_rating_comment: comment === undefined ? song.my_rating_comment : result.comment,
            }
          : song
      )));
      if (comment !== undefined) {
        setCommentDrafts((previous) => ({ ...previous, [songId]: undefined }));
      }
    } catch (error) {
      setRatingError(error.message);
    } finally {
      setSavingRatings((previous) => ({ ...previous, [songId]: false }));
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
      {ratingError && <p role="alert">{ratingError}</p>}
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
              <th scope="col">Rating</th>
              <th scope="col">Comment</th>
            </tr>
          </thead>
          <tbody>
            {songs.map((song) => (
              <tr key={song.song_id}>
                <td>{song.song_name}</td>
                <td>{song.artist_name}</td>
                <td>{song.album_name}</td>
                <td>{song.year_produced}</td>
                <td>
                  <select
                    aria-label={'Rating for ' + song.song_name}
                    value={song.my_rating ?? ''}
                    disabled={savingRatings[song.song_id]}
                    onChange={(event) => saveRating(song.song_id, Number(event.target.value))}
                  >
                    <option value="" disabled>Unrated</option>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <option key={score} value={score}>{score}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <textarea
                    aria-label={'Rating comment for ' + song.song_name}
                    rows={2}
                    maxLength={100}
                    value={commentDrafts[song.song_id] ?? song.my_rating_comment ?? ''}
                    disabled={song.my_rating == null || savingRatings[song.song_id]}
                    onChange={(event) => {
                      const comment = event.target.value;
                      setCommentDrafts((previous) => ({ ...previous, [song.song_id]: comment }));
                    }}
                  />
                  <button
                    type="button"
                    disabled={song.my_rating == null || savingRatings[song.song_id]
                      || commentDrafts[song.song_id] === undefined}
                    onClick={() => saveRating(song.song_id, song.my_rating, commentDrafts[song.song_id])}
                  >
                    Save comment
                  </button>
                </td>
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
