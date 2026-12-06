const { createHash, randomBytes } = require('node:crypto');
const session = require('express-session');
const db = require('../server/db');
const { frontendOrigin } = require('./config');

function registerSpotifyAuth(app) {
  const {
    SPOTIFY_CLIENT_ID: clientId,
    SPOTIFY_REDIRECT_URI: redirectUri,
    SESSION_SECRET: sessionSecret,
  } = process.env;

  if (!clientId || !redirectUri || !sessionSecret) {
    return;
  }

  app.use(session({
    name: 'mbyn.sid',
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: redirectUri.startsWith('https:') },
  }));

  app.get('/auth/spotify/login', (req, res, next) => {
    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    req.session.spotifyAuth = { state, verifier };

    const authorizeUrl = new URL('https://accounts.spotify.com/authorize');
    authorizeUrl.search = new URLSearchParams({
      client_id: clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      state,
      code_challenge_method: 'S256',
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      scope: 'user-read-private playlist-read-private',
    }).toString();

    req.session.save((error) => {
      if (error) return next(error);
      res.redirect(authorizeUrl.toString());
    });
  });

  app.get('/auth/spotify/callback', async (req, res) => {
    const pending = req.session.spotifyAuth;
    delete req.session.spotifyAuth;
    const profileUrl = new URL('/#profile', frontendOrigin);
    if (!pending || req.query.state !== pending.state) {
      return res.status(400).send('Invalid Spotify sign-in. Start again from your profile.');
    }

    if (req.query.error || typeof req.query.code !== 'string') {
      profileUrl.searchParams.set('spotify', 'cancelled');
      return res.redirect(profileUrl.toString());
    }

    try {
      const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          code: req.query.code,
          redirect_uri: redirectUri,
          code_verifier: pending.verifier,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!tokenResponse.ok) throw new Error('Spotify token HTTP ' + tokenResponse.status);
      const { access_token: accessToken } = await tokenResponse.json();
      if (!accessToken) throw new Error('Missing Spotify access token');

      const profileResponse = await fetch('https://api.spotify.com/v1/me', {
        headers: { Authorization: 'Bearer ' + accessToken },
        signal: AbortSignal.timeout(10000),
      });
      if (!profileResponse.ok) throw new Error('Spotify profile HTTP ' + profileResponse.status);
      const profile = await profileResponse.json();
      if (!profile.account_id) throw new Error('Missing Spotify account ID');

      const user = await createUser(profile.display_name || 'Spotify user', profile.account_id);

      await new Promise((resolve, reject) => {
        req.session.regenerate((error) => error ? reject(error) : resolve());
      });
      req.session.userId = user.insertId;
      req.session.spotifyAccessToken = accessToken;
      await new Promise((resolve, reject) => {
        req.session.save((error) => error ? reject(error) : resolve());
      });
    } catch (error) {
      console.error('Spotify sign-in failed:', error.code || error.message);
      profileUrl.searchParams.set('spotify', 'failed');
    }

    res.redirect(profileUrl.toString());
  });

  app.post('/auth/logout', (req, res, next) => {
    if (req.get('origin') !== frontendOrigin) return res.sendStatus(403);
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie('mbyn.sid');
      res.sendStatus(204);
    });
  });
}

async function createUser(name, spotifyAccountId) {
  const [result] = await db.execute(
    `INSERT INTO user (name, number_of_ratings, spotify_account_id)
      VALUES (?, 0, ?)
      ON DUPLICATE KEY UPDATE uid = LAST_INSERT_ID(uid)`,
    [Array.from(name).slice(0, 20).join(''), spotifyAccountId],
  );
  return result;
}
module.exports = registerSpotifyAuth;
