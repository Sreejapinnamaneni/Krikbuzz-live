import { db } from './db.js';
import { hasFans } from './hub.js';
import { scoreOver } from './predictions.js';
import { loadCommentary, comment } from './commentary.js';

let lastSeen = Date.now();
export const touch = () => { lastSeen = Date.now(); };

const outcomes = [0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 4, 4, 6, 'W', 'wide'];

function nextBall(p) {
  let s = p;
  if (!p || p.inningsOver) {            // start a new innings
    const innings = p?.innings === 1 ? 2 : 1;
    s = { seq: p?.seq ?? 0, cycle: !p ? 1 : innings === 1 ? p.cycle + 1 : p.cycle,
      innings, target: innings === 2 ? p.total + 1 : null,
      total: 0, wickets: 0, legal: 0, striker: 1, other: 2 };
  }
  const o = outcomes[Math.floor(Math.random() * outcomes.length)];
  const wide = o === 'wide', wicket = o === 'W';
  const runs = wide ? 1 : wicket ? 0 : o;
  const over = Math.floor(s.legal / 6) + 1;

  const b = { ...s, type: 'ball', seq: s.seq + 1, over, ball: (s.legal % 6) + 1,
    batter: `Batter ${s.striker}`, bowler: `Bowler ${((over - 1) % 5) + 1}`,
    runs, batterRuns: wide ? 0 : runs, wide, wicket,
    total: s.total + runs, legal: s.legal + (wide ? 0 : 1),
    wickets: s.wickets + (wicket ? 1 : 0) };

  if (wicket) b.striker = b.wickets + 2;                        // new batter
  if (!wide && runs % 2 === 1) [b.striker, b.other] = [b.other, b.striker];
  if (!wide && b.legal % 6 === 0) [b.striker, b.other] = [b.other, b.striker];

  b.overs = `${Math.floor(b.legal / 6)}.${b.legal % 6}`;
  b.runRate = b.legal ? Number((b.total * 6 / b.legal).toFixed(2)) : 0;
  b.inningsOver = b.legal === 30 || b.wickets === 10 || (b.target !== null && b.total >= b.target);
  return b;
}

export async function startSimulator(onBall = () => {}) {
  const res = await db.query("SELECT data FROM balls WHERE match_id='demo' ORDER BY seq DESC LIMIT 1");
  let last = res.rows[0]?.data;          // continue where we stopped

  async function tick() {
      if (!hasFans() && Date.now() - lastSeen > 120000) return setTimeout(tick, 1000);
    try {
      const b = nextBall(last);
      b.commentary = comment(b);
      await db.query("INSERT INTO balls (match_id, seq, cycle, data) VALUES ('demo',$1,$2,$3)",
        [b.seq, b.cycle, b]);
      last = b;
      onBall(b);
     if ((!b.wide && b.legal % 6 === 0) || b.inningsOver) await scoreOver(b);
 // every 100 balls, delete old matches to save space
      if (b.seq % 100 === 0)
        await db.query("DELETE FROM balls WHERE match_id='demo' AND cycle < $1", [b.cycle - 	1]);                       // WebSocket will use this next
        } catch (e) {
      console.error(e.message);
      // re-read the last saved ball, so seq never gets stuck
      try {
        const r = await db.query("SELECT data FROM balls WHERE match_id='demo' ORDER BY seq DESC LIMIT 1");
        last = r.rows[0]?.data;
      } catch {}
    }
    setTimeout(tick, 2500);
  }
  loadCommentary();
  tick();
}