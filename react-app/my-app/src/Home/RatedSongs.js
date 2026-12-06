import { useEffect, useState } from 'react';

export default function RatedSongs() {
  const [ratings, setRatings] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadRatings() {
      try {
        const response = await fetch(
          'http://127.0.0.1:5001/api/me/ratings',
          { credentials: 'include', signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error('Could not load your ratings.');
        }

        setRatings(await response.json());
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message);
      }
    }

    loadRatings();
    return () => controller.abort();
  }, []);

  return (
    <section className="rated-songs">
      <h2>My rated songs</h2>

      {error && <p role="alert">{error}</p>}
      {!error && ratings === null && <p>Loading your ratings…</p>}
      {ratings?.length === 0 && <p>You haven’t rated any songs yet.</p>}

      {ratings?.length > 0 && (
        <div className="rated-songs-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Song</th>
              <th scope="col">Artist</th>
              <th scope="col">Rating</th>
              <th scope="col">Comment</th>
            </tr>
          </thead>
          <tbody>
            {ratings.map((rating) => (
              <tr key={rating.song_id}>
                <td>{rating.song_name}</td>
                <td>{rating.artist_name}</td>
                <td>{rating.score}/5</td>
                <td>{rating.comment ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </section>
  );
}