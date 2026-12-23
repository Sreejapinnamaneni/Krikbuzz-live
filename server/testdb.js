import 'dotenv/config';
import pg from 'pg';

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const result = await db.query('SELECT NOW()');
console.log('Database connected:', result.rows[0].now);
await db.end();