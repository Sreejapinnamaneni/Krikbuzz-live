import 'dotenv/config';
import pg from 'pg';

export const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  keepAlive: true,                  // keeps the connection active
  idleTimeoutMillis: 10000,         // closes unused connections early
  connectionTimeoutMillis: 10000    // gives up after 10 seconds
});

// Without this, a dropped idle connection can crash the server
db.on('error', err => console.error('DB connection lost:', err.message));