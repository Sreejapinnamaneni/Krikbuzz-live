import { db } from './db.js';

const buckets = ['0-5', '6-10', '11+'];

export async function predict(req, res) {
  const { innings, over, bucket } = req.body || {};
  if (![1, 2].includes(innings) || !Number.isInteger(over) || over < 1 || over > 20 || !buckets.includes(bucket))
    return res.status(400).json({ error: 'Invalid prediction' });

  const r = await db.query('SELECT data FROM balls WHERE match_id=$1 ORDER BY seq DESC LIMIT 1', [req.params.id]);
  const last = r.rows[0]?.data;
  const cycle = !last ? 1 : last.innings === 2 && last.inningsOver ? last.cycle + 1 : last.cycle;

  // locked if this over (or a later one) has already started
  const started = last && last.cycle === cycle &&
    (last.innings > innings || (last.innings === innings && last.over >= over));
  if (started) return res.status(409).json({ error: 'Predictions are locked for this over' });

  const saved = await db.query(
    `INSERT INTO predictions (user_id, match_id, cycle, innings, over, bucket)
     VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING *`,
    [req.user.id, req.params.id, cycle, innings, over, bucket]);
  if (!saved.rows[0]) return res.status(409).json({ error: 'You already predicted this over' });
  res.status(201).json({ prediction: saved.rows[0] });
}

// 10 points for the right bucket, 3 for the one next to it
export async function scoreOver(b) {
  const r = await db.query(
    `SELECT SUM((data->>'runs')::int) AS runs FROM balls
     WHERE match_id='demo' AND cycle=$1 AND (data->>'innings')::int=$2 AND (data->>'over')::int=$3`,
    [b.cycle, b.innings, b.over]);
  const runs = Number(r.rows[0].runs);
  const right = runs <= 5 ? 0 : runs <= 10 ? 1 : 2;
  const near = buckets.filter((_, i) => Math.abs(i - right) === 1);
  await db.query(
    `UPDATE predictions SET points = CASE WHEN bucket=$1 THEN 10 WHEN bucket = ANY($2) THEN 3 ELSE 0 END
     WHERE match_id='demo' AND cycle=$3 AND innings=$4 AND over=$5`,
    [buckets[right], near, b.cycle, b.innings, b.over]);
}

export async function leaderboard(req, res) {
  const r = await db.query(
    `SELECT u.name, COALESCE(SUM(p.points),0)::int AS points
     FROM predictions p JOIN users u ON u.id=p.user_id
     WHERE p.match_id=$1 GROUP BY u.id, u.name ORDER BY points DESC LIMIT 20`,
    [req.params.id]);
  res.json({ leaderboard: r.rows });
}