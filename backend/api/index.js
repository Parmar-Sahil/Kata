// Vercel serverless entry. `npm run build` compiles src/ to dist/ first,
// so this file stays plain JavaScript and only wires the existing Express app.
const { createApp } = require('../dist/app');
const { env } = require('../dist/config/env');
const { connectToDatabase } = require('../dist/lib/db');

const app = createApp();

// Warm function instances reuse one MongoDB connection instead of reconnecting per request.
let connection = null;

function ensureDatabase() {
  if (!env.MONGODB_URI) throw new Error('MONGODB_URI is required');
  if (!connection) {
    connection = connectToDatabase(env.MONGODB_URI).catch((error) => {
      connection = null; // let the next request retry
      throw error;
    });
  }
  return connection;
}

module.exports = async function handler(req, res) {
  try {
    await ensureDatabase();
  } catch (error) {
    console.error('Database connection failed', error);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: { code: 'DATABASE_UNAVAILABLE', message: 'Database is not reachable' } }));
    return;
  }
  return app(req, res);
};