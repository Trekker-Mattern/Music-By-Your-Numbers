const db = require('../../server/db');

module.exports = (app) => {
  app.get('/api/me', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!Number.isInteger(req.session?.userId)) return res.sendStatus(401);
    const [users] = await db.execute(
        'SELECT uid, name FROM user WHERE uid = ?',
        [req.session.userId]
    );
    if (!users.length) return res.sendStatus(401);
    res.json(users[0]);
  });
};