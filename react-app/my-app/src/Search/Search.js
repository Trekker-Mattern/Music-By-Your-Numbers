import "./Search.css"
import { useEffect, useState } from 'react';
  


export default function Search() {


  const [songs, setSongs] = useState(null);
  const [error, setError] = useState('');


  return (
    <>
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
          <td><button onClick={() => setSongsFromBackend(setSongs, setError, `${encodeURIComponent(getTextFromInput())}`)}>Search For Name</button></td>
          <td></td>
        </tr>
      </tbody>
    </table>

    <br></br>

    <main>
      <h1>Songs</h1>
      {error && <p role="alert">Could not load songs. {error}</p>}
      {!error && songs === null && <p>Search for songs to display them here.</p>}
      {songs?.length === 0 && <p>No songs found.</p>}
      {songs?.length > 0 && (
        <table className="song-table">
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


async function queryBackend(query){
  let songs = null;
  let error = null;
  let httprequest = `http://localhost:5001/api/songs?name=${encodeURIComponent(query)}`;
  try {
    const response = await fetch(httprequest);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    songs = await response.json();
  } catch (caughtError) {
    error = caughtError.message;
  }
  if (error) {
    console.error('Error fetching songs:', error);
    songs = null;
  }
  return [songs, error];
}