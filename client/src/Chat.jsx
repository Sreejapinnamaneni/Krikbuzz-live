import { useEffect, useState } from 'react';

const API = import.meta.env.DEV ? 'http://localhost:4000' : '';
const WS = import.meta.env.DEV ? 'ws://localhost:4000' : location.origin.replace('http', 'ws');

export default function Chat() {
  const [list, setList] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let ws, timer, stopped = false;
    function connect() {
      ws = new WebSocket(`${WS}/ws?matchId=demo`);
      ws.onmessage = e => {
        const m = JSON.parse(e.data);
        if (m.type === 'chat') setList(old => [...old, m].slice(-20));
      };
      ws.onclose = () => { if (!stopped) timer = setTimeout(connect, 1000); };
    }
    connect();
    return () => { stopped = true; clearTimeout(timer); ws.close(); };
  }, []);

  async function send() {
    const res = await fetch(`${API}/api/matches/demo/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify({ text })
    });
    const data = await res.json();
    setError(res.ok ? '' : data.error);
    if (res.ok) setText('');
  }

  return (
    <section>
      <h2>Fan chat</h2>
      {list.map((m, i) => <p key={i}><strong>{m.name}:</strong> {m.text}</p>)}
      <input aria-label="Chat message" placeholder="Say something" value={text}
        onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} />
      <button onClick={send}>Send</button>
      <p role="alert">{error}</p>
    </section>
  );
}