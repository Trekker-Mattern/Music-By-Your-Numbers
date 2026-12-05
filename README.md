# Music-By-Your-Numbers
Database Project for CSC436

## Local Spotify sign-in

1. In the Spotify Developer Dashboard, register
   `http://127.0.0.1:5001/auth/spotify/callback` and allowlist the tester's
   Spotify account if your app is in Development Mode.
2. In `server/.env`, set `SPOTIFY_CLIENT_ID`, `SPOTIFY_REDIRECT_URI`,
   `FRONTEND_ORIGIN=http://127.0.0.1:3000`, and a random `SESSION_SECRET`.
3. After creating the base schema, select `spotifyRating` and run the
   migrations in order. Skip any migration already applied to your database.
   Install dependencies in `server`, `backend`, and `react-app/my-app`.
4. Run `node backend/server.js` and, in a second terminal,
   `npm --prefix react-app/my-app start`. Open
   `http://127.0.0.1:3000/#profile` and select **Connect Spotify**.

Local sessions are held in memory and expire when the backend restarts.

## Import a playlist

After applying migration 003, restart Express and connect Spotify again to
approve playlist access. Open **Import**, paste an open.spotify.com playlist
link you own or collaborate on, and preview the tracks. **Import playlist**
saves the unique tracks and opens their rating table. Reimport the playlist
to update its membership while keeping ratings for previously imported songs.
