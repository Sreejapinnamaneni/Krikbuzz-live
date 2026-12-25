import { Router } from 'express';
import { db } from './db.js';
import { requireAuth } from './middleware.js';
import { predict, leaderboard } from './predictions.js';
import { chat } from './chat.js';
import { ask } from './ask.js';
import { requireAdmin } from './middleware.js';
import { simulate } from './simulator.js';

export const matches = Router();

matches.get('/', async (req, res) => {
  res.json((await db.query('SELECT * FROM matches')).rows);
});

matches.get('/:id/balls', async (req, res) => {
  const since = parseInt(req.query.since) || 0;
  const r = await db.query('SELECT data FROM balls WHERE match_id=$1 AND seq>$2 ORDER BY seq',
    [req.params.id, since]);
  res.json({ balls: r.rows.map(row => row.data) });
});

matches.post('/:id/predictions', requireAuth, predict);
matches.get('/:id/leaderboard', leaderboard);
matches.post('/:id/chat', requireAuth, chat);
matches.post('/:id/ask', ask);
matches.post('/:id/simulate', requireAuth, requireAdmin, simulate);