import "./Search.css"
import { useEffect, useState } from 'react';

export default function Search({ playlist }) {


  const [songs, setSongs] = useState(null);
  const [error, setError] = useState('');
  const [ratingError, setRatingError] = useState('');
  
  const [commentDrafts, setCommentDrafts] = useState({});
  const [savingRatings, setSavingRatings] = useState({});

  useEffect(() => {
    if (!playlist) return;
    const controller = new AbortController();
    setSongs(null);
    setError('');
    queryBackend('', playlist.playlist_id, controller.signal).then(([rows, errorMessage]) => {
      if (controller.signal.aborted) return;
      setSongs(rows);
      setError(errorMessage);
    });
    return () => controller.abort();
  }, [playlist]);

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

      setSongs((previous) => previous?.map((song) => (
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
    {!playlist && <>
    <div id="searchpage">
      <h1>Search Page</h1>
      <p>This is the search page content.</p>
      <input type="checkbox" id="song_checkbox"></input><label for="song_checkbox">Song</label>
      <input type="checkbox" id="artist_checkbox"></input> <label for="artist_checkbox">Artist</label>
      <input type="checkbox" id="album_checkbox"></input> <label for="album_checkbox">Album</label>
      <input type="checkbox" id="avg_rating_checkbox"></input> <label for="avg_rating_checkbox">Avg Rating</label>
      <hr></hr>
      <input type="text" placeholder="Song Name"></input>
      <input type="text" placeholder="Artist Name"></input>
      <input type="text" placeholder="Album Name"></input>
      <input type="text" placeholder="Album Year"></input>
      <input type="text" placeholder="Avg Rating"></input>
      <br></br>
      <button onClick={() => setSongsFromBackend(setSongs, setError, getTextFromInput())}>Search</button>
    </div>

    <br></br>
    <table className="query-table">
      <thead>
        <tr>
          <th scope="col">Queries</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><button onClick={() => setSongsFromBackend(setSongs, setError, `${getTextFromInput()}`)}>Search For Name</button></td>
          <td></td>
        </tr>
      </tbody>
    </table>

    <br></br>

    </>}

    <main>
      <h1>{playlist ? playlist.playlist_name : 'Songs'}</h1>
      {ratingError && <p id="rating-error" role="alert">{ratingError}</p>}
      {error && <p role="alert">Could not load songs. {error}</p>}
      {!error && songs === null && <p>{playlist ? 'Loading playlist songs…' : 'Search for songs to display them here.'}</p>}
      {songs?.length === 0 && <p>No songs found.</p>}
      {songs?.length > 0 && (
        <table className="song-table">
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
                <td>
                  {song.spotify_track_id
                    ? <a href={'https://open.spotify.com/track/' + song.spotify_track_id}>{song.song_name}</a>
                    : song.song_name}
                </td>
                <td>{song.artist_name}</td>
                <td>{song.album_name}</td>
                <td>{song.year_produced}</td>

                <td>
                  <select
                    aria-label={'Rating for ' + song.song_name}
                    value={song.my_rating ?? ''}
                    aria-describedby="rating-error"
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

async function setSongsFromBackend(setSongs, setError, query='') {
  const [songResults, errorMessage] = await queryBackend(query);
  setSongs(songResults);
  setError(errorMessage);
}

function getTextFromInput() {
  const inputElement = document.querySelector('input[type="text"]');
  if (inputElement) {
    return inputElement.value;
  }
  return '';
}


async function queryBackend(query, playlistId, signal) {
  let songs = null;
  let error = null;
  const url = new URL('http://127.0.0.1:5001/api/songs');
  if (query) url.searchParams.set('name', query);
  if (playlistId !== undefined) url.searchParams.set('playlist', playlistId);
  try {
    const response = await fetch(url, { credentials: 'include', signal });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    songs = await response.json();
  } catch (caughtError) {
    if (!signal?.aborted) error = caughtError.message;
  }
  if (error) {
    console.error('Error fetching songs:', error);
    songs = null;
  }
  return [songs, error];
}