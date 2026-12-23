import 'dotenv/config';
import pg from 'pg';

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

await db.query(`
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'fan' CHECK (role IN ('fan','admin'))
  );
  CREATE TABLE IF NOT EXISTS matches (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS balls (
    match_id TEXT REFERENCES matches(id),
    seq INTEGER,
    cycle INTEGER NOT NULL,
    data JSONB NOT NULL,
    commentary TEXT,
    PRIMARY KEY (match_id, seq)
  );
  CREATE TABLE IF NOT EXISTS predictions (
    user_id INTEGER REFERENCES users(id),
    match_id TEXT REFERENCES matches(id),
    cycle INTEGER,
    innings INTEGER,
    over INTEGER,
    bucket TEXT NOT NULL CHECK (bucket IN ('0-5','6-10','11+')),
    points INTEGER,
    PRIMARY KEY (user_id, match_id, cycle, innings, over)
  );
  CREATE TABLE IF NOT EXISTS chat_messages (
    id SERIAL PRIMARY KEY,
    match_id TEXT REFERENCES matches(id),
    user_id INTEGER REFERENCES users(id),
    text TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
  );
  INSERT INTO matches VALUES ('demo', 'Demo Match') ON CONFLICT DO NOTHING;
`);

console.log('Tables created');
await db.end();