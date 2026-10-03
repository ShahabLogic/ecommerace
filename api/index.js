// Vercel serverless entry — imports Express app from server.js
// This ensures Vercel always gets DB connection from env vars (DATABASE_URL Postgres)
const app = require('../server.js');

module.exports = app;
