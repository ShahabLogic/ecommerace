// Vercel serverless entry — imports Express app from server.js
// This ensures Vercel always gets DB connection from env vars (MONGODB_URI set in dashboard)
const app = require('../server.js');

module.exports = app;
