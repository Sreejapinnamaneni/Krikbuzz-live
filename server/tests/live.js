import WebSocket from 'ws';
import assert from 'node:assert';

const site = 'https://krikbuzz-live-6d5n.onrender.com';
const health = await (await fetch(`${site}/api/health`)).json();
assert.equal(health.status, 'ok');

const seen = new Map();     // seq -> arrival times
const clients = Array.from({ length: 50 }, () => {
  const ws = new WebSocket(`${site.replace('https', 'wss')}/ws?matchId=demo`);
  ws.on('message', m => {
    const b = JSON.parse(m);
    if (b.type === 'ball') seen.set(b.seq, [...(seen.get(b.seq) || []), Date.now()]);
  });
  return ws;
});

setTimeout(() => {
  const full = [...seen.values()].filter(t => t.length === 50);
  console.log('Balls received by all 50 clients:', full.length);
  console.log('Worst gap between first and last client (ms):',
    Math.max(...full.map(t => Math.max(...t) - Math.min(...t))));
  clients.forEach(ws => ws.close());
}, 20000);