import { useEffect, useState } from 'react';
import Predict from './Predict.jsx';
import Chat from './Chat.jsx';
import Ask from './Ask.jsx';

const WS = import.meta.env.DEV ? 'ws://localhost:4000'
  : location.origin.replace('http', 'ws');

export default function App() {
  const [balls, setBalls] = useState([]);
  const [online, setOnline] = useState(false);

  useEffect(() => {
    let ws, timer, lastSeq = 0, stopped = false;
    function connect() {
      ws = new WebSocket(`${WS}/ws?matchId=demo&since=${lastSeq}`);
      ws.onopen = () => setOnline(true);
      ws.onmessage = e => {
        const b = JSON.parse(e.data);
        if (b.type !== 'ball' || b.seq <= lastSeq) return;
        lastSeq = b.seq;
        setBalls(old => [b, ...old].slice(0, 60));   // newest first
      };
      ws.onclose = () => {
        setOnline(false);
        if (!stopped) timer = setTimeout(connect, 1000);  // reconnect
      };
    }
    connect();
    return () => { stopped = true; clearTimeout(timer); ws.close(); };
  }, []);

  const s = balls[0];
  const feed = balls.filter(b => b.cycle === s?.cycle && b.innings === s?.innings);

  return (
    <main>
      <h1>Krikbuzz Live</h1>
      <p role="status">{online ? '🟢 Live' : '🔴 Reconnecting...'}</p>
      {!s ? <p>Waiting for the first ball...</p> : (
        <section className="card" aria-live="polite">
          <h2>{s.total}/{s.wickets}</h2>
          <p>Innings {s.innings} · Overs {s.overs} · Run rate {s.runRate}</p>
          {s.target && <p>Target: {s.target}</p>}
        </section>
      )}
    <Predict ball={s} />
<Chat />
<Ask />
      <ul>
        {feed.map(b => (
          <li key={b.seq}>
            <strong>{b.over - 1}.{b.ball}</strong> {b.bowler} to {b.batter}:{' '}
            {b.wicket ? 'WICKET' : b.wide ? 'wd' : `${b.runs} run(s)`}
	     <div>{b.commentary}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}