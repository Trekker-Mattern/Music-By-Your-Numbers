import "./Search.css"
import { useEffect, useState } from 'react';

export default function Search({ playlist }) {


  const [songs, setSongs] = useState(null);
  const [error, setError] = useState('');
  const [ratingError, setRatingError] = useState('');
  const [searchFields, setSearchFields] = useState(null);
  
  const [commentDrafts, setCommentDrafts] = useState({});
  const [savingRatings, setSavingRatings] = useState({});

  useEffect(() => {
    if (!playlist) return;
    const controller = new AbortController();
    setSongs(null);
    setError('');
    setSearchFields(null);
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
      <input type="checkbox" id="year_checkbox"></input> <label for="year_checkbox">Year</label>
      <input type="checkbox" id="avg_rating_checkbox"></input> <label for="avg_rating_checkbox">Avg Rating</label>
      <hr></hr>
      <input type="text" id="song_input" placeholder="Song Name"></input>
      <input type="text" id="artist_input" placeholder="Artist Name"></input>
      <input type="text" id="album_input" placeholder="Album Name"></input>
      <input type="text" id="year_input" placeholder="Album Year"></input>
      <input type="text" id="avg_rating_input" placeholder="Avg Rating"></input>
      <br></br>
      {/* <button onClick={() => {
        setSearchFields(null);
        setSongsFromBackend(setSongs, setError, getTextFromInput());
      }}>Search</button> */}
      <button onClick={() => testNewSearch(setSongs, setError, setSearchFields)}>Search New</button>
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
          <td><button onClick={() => {
            setSearchFields(null);
            setSongsFromBackend(setSongs, setError, `${getTextFromInput('song_input')}`);
          }}>Search For Name</button></td>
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
        searchFields?.length === 0 ? (
          <p>{songs.length} matching rows; select a field to display columns.</p>
        ) : searchFields ? (
          <table className="song-table">
            <thead>
              <tr>
                {searchFields.map((field) => <th key={field.key} scope="col">{field.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {songs.map((song) => (
                <tr key={song._row_id}>
                  {searchFields.map((field) => (
                    <td key={field.key}>
                      {song[field.key] ?? (field.key === 'average_rating' ? 'No ratings' : '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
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
        )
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

function getTextFromInput(inputId) {
  const inputElement = document.querySelector(`input[id="${inputId}"]`);
  if (inputElement) {
    return inputElement.value;
  }
  return '';
}

async function testNewSearch(setSongs, setError, setSearchFields) {
  const checkboxes = getValuesFromCheckboxes();
  const song = getTextFromInput('song_input');
  const artist = getTextFromInput('artist_input');
  const album = getTextFromInput('album_input');
  const year = getTextFromInput('year_input');
  const avgRating = getTextFromInput('avg_rating_input');
  const fields = [
    { selected: checkboxes.song, key: 'song_name', label: 'Song' },
    { selected: checkboxes.artist, key: 'artist_name', label: 'Artist' },
    { selected: checkboxes.album, key: 'album_name', label: 'Album' },
    { selected: checkboxes.year, key: 'year_produced', label: 'Year' },
    { selected: checkboxes.avgRating, key: 'average_rating', label: 'Avg Rating' },
  ].filter((field) => field.selected);

  try {
    const response = await fetch('http://127.0.0.1:5001/api/songs/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        req_song: Boolean(song),
        show_song: checkboxes.song,
        song,
        req_artist: Boolean(artist),
        show_artist: checkboxes.artist,
        artist,
        req_album: Boolean(album),
        show_album: checkboxes.album,
        album,
        req_year: Boolean(year),
        show_year: checkboxes.year,
        year,
        req_avg_rating: Boolean(avgRating),
        show_avg_rating: checkboxes.avgRating,
        avg_rating: avgRating,
      }),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    setSongs(await response.json());
    setSearchFields(fields);
    setError('');
  } catch (caughtError) {
    setSongs(null);
    setSearchFields(null);
    setError(caughtError instanceof Error ? caughtError.message : String(caughtError));
  }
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

function getValuesFromCheckboxes() {
  const songCheckbox = document.getElementById('song_checkbox');
  const artistCheckbox = document.getElementById('artist_checkbox');
  const albumCheckbox = document.getElementById('album_checkbox');
  const yearCheckbox = document.getElementById('year_checkbox');
  const avgRatingCheckbox = document.getElementById('avg_rating_checkbox');
  return {
    song: songCheckbox ? songCheckbox.checked : false,
    artist: artistCheckbox ? artistCheckbox.checked : false,
    album: albumCheckbox ? albumCheckbox.checked : false,
    year: yearCheckbox ? yearCheckbox.checked : false,
    avgRating: avgRatingCheckbox ? avgRatingCheckbox.checked : false
  };
}