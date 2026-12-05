const frontendOrigin = new URL(process.env.FRONTEND_ORIGIN || 'http://127.0.0.1:3000').origin;

module.exports = { frontendOrigin };
