import { WebSocketServer } from 'ws';
import { db } from './db.js';

const fans = new Set();
export const hasFans = () => fans.size > 0;
const send = (ws, data) => ws.readyState === 1 && ws.send(JSON.stringify(data));

export function startHub(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', async (ws, req) => {
    const params = new URL(req.url, 'http://x').searchParams;
    const fan = { ws, matchId: params.get('matchId'), waiting: [] };
    fans.add(fan);                        // start collecting live balls now
    ws.on('close', () => fans.delete(fan));

    try {
      let last = 0;
      if (params.has('since')) {          // send missed balls first
        last = parseInt(params.get('since')) || 0;
        const r = await db.query(
          'SELECT data FROM balls WHERE match_id=$1 AND seq>$2 ORDER BY seq',
          [fan.matchId, last]);
        for (const row of r.rows) {
          send(ws, row.data);
          last = row.data.seq;
        }
      }
      // then balls that arrived meanwhile, skipping duplicates
      for (const b of fan.waiting) if (b.seq > last) send(ws, b);
      fan.waiting = null;                 // fan is now fully live
    } catch {
      ws.close();                         // the app will reconnect
    }
  });
}

export function broadcast(matchId, ball) {
  for (const fan of fans) {
    if (fan.matchId !== matchId) continue;
    if (fan.waiting) fan.waiting.push(ball);
    else send(fan.ws, ball);
  }
}