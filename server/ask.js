import { db } from './db.js';

const intents = ['TOP_SCORER', 'SCORE', 'WICKETS', 'BOUNDARIES', 'NONE'];

async function classify(q) {
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b', reasoning_effort: 'low', max_completion_tokens: 300,
        messages: [
          { role: 'system', content: `Classify a question about the CURRENT cricket match. Reply with one word: ${intents.join(', ')}. TOP_SCORER = who has most runs. SCORE = current team score. WICKETS = wickets fallen. BOUNDARIES = count of fours and sixes. Anything else, including a specific player or over, past matches or predictions, is NONE.` },
          { role: 'user', content: q }
        ]
      }),
      signal: AbortSignal.timeout(5000)
    });
    const word = (await r.json()).choices?.[0]?.message?.content?.trim();
    if (intents.includes(word)) return word;
  } catch {}
  // backup when the AI is unavailable: exact common questions only
  const s = q.toLowerCase().replace(/[?.!]/g, '').trim();
  const known = { 'who is the top scorer': 'TOP_SCORER', 'what is the score': 'SCORE',
    'how many wickets have fallen': 'WICKETS', 'how many boundaries': 'BOUNDARIES' };
  return known[s] || 'NONE';
}

export async function ask(req, res) {
  const q = String(req.body?.question || '').slice(0, 200);
  if (!q) return res.status(400).json({ error: 'Ask a question' });
  const intent = await classify(q);
  const r = await db.query(
    `SELECT data FROM balls WHERE match_id=$1 AND cycle=(SELECT MAX(cycle) FROM balls WHERE match_id=$1) ORDER BY seq`,
    [req.params.id]);
  const balls = r.rows.map(x => x.data);
  const last = balls.at(-1);
  let answer = "I can't answer that from this match's data.";

  if (last && intent === 'SCORE')
    answer = `Innings ${last.innings}: ${last.total}/${last.wickets} after ${last.overs} overs.`;
  if (last && intent === 'WICKETS')
    answer = `${last.wickets} wicket(s) have fallen in innings ${last.innings}.`;
  if (last && intent === 'BOUNDARIES')
    answer = `${balls.filter(b => b.batterRuns === 4).length} fours and ${balls.filter(b => b.batterRuns === 6).length} sixes in this match.`;
  if (last && intent === 'TOP_SCORER') {
    const runs = {};
    for (const b of balls) {
      const key = `${b.batter} (innings ${b.innings})`;
      runs[key] = (runs[key] || 0) + b.batterRuns;
    }
    const best = Math.max(...Object.values(runs));
    const names = Object.keys(runs).filter(k => runs[k] === best);
    answer = `${names.join(' and ')}: ${best} runs.`;
  }
  res.json({ answer });
}