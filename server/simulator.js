import { db } from './db.js';
import { hasFans } from './hub.js';
import { scoreOver } from './predictions.js';
import { loadCommentary, comment } from './commentary.js';

const outcomes = [0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 4, 4, 6, 'W', 'wide'];
let lastSeen = Date.now();
export const touch = () => { lastSeen = Date.now(); };

const BAT = [
  ['Arjun', 'Kiran', 'Rohan', 'Vikram', 'Sai', 'Nikhil', 'Aditya', 'Manoj', 'Harsha', 'Tarun', 'Ravi'],
  ['Kabir', 'Imran', 'Dev', 'Yash', 'Farhan', 'Aman', 'Varun', 'Pranav', 'Sameer', 'Joel', 'Anil']
];
const BOWL = [['Naveen', 'Suresh', 'Ajay', 'Irfan', 'Deepak'], ['Rahul', 'Charan', 'Mohit', 'Akash', 'Vishal']];

export function nextBall(p) {
  let s = p;
  if (!p || p.inningsOver) {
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
        batter: BAT[s.innings - 1][s.striker - 1], bowler: BOWL[s.innings - 1][(over - 1) % 5],
    runs, batterRuns: wide ? 0 : runs, wide, wicket,
    total: s.total + runs, legal: s.legal + (wide ? 0 : 1),
    wickets: s.wickets + (wicket ? 1 : 0) };
  if (wicket) b.striker = b.wickets + 2;
  if (!wide && runs % 2 === 1) [b.striker, b.other] = [b.other, b.striker];
  if (!wide && b.legal % 6 === 0) [b.striker, b.other] = [b.other, b.striker];
  b.overs = `${Math.floor(b.legal / 6)}.${b.legal % 6}`;
  b.runRate = b.legal ? Number((b.total * 6 / b.legal).toFixed(2)) : 0;
  b.inningsOver = b.legal === 30 || b.wickets === 10 || (b.target !== null && b.total >= b.target);
  return b;
}

let send = () => {};
let queue = Promise.resolve();   // one ball at a time, so seq never clashes

async function bowl() {
  const r = await db.query("SELECT data FROM balls WHERE match_id='demo' ORDER BY seq DESC LIMIT 1");
  const b = nextBall(r.rows[0]?.data);
  b.commentary = comment(b);
  await db.query("INSERT INTO balls (match_id, seq, cycle, data) VALUES ('demo',$1,$2,$3)",
    [b.seq, b.cycle, b]);
  send(b);
  if ((!b.wide && b.legal % 6 === 0) || b.inningsOver) await scoreOver(b);
  if (b.seq % 100 === 0)
    await db.query("DELETE FROM balls WHERE match_id='demo' AND cycle < $1", [b.cycle - 1]);
  return b;
}

function step() {
  const next = queue.then(bowl);
  queue = next.catch(() => {});
  return next;
}

export async function simulate(req, res) {
  if (req.params.id !== 'demo') return res.status(404).json({ error: 'Match not found' });
  res.json({ ball: await step() });
}

export function startSimulator(onBall = () => {}) {
  send = onBall;
  loadCommentary();
  async function tick() {
    if (hasFans() || Date.now() - lastSeen < 120000) {
      try { await step(); } catch (e) { console.error(e.message); }
    }
    setTimeout(tick, 2500);
  }
  tick();
}