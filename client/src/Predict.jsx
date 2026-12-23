import { useEffect, useState } from 'react';

const API = import.meta.env.DEV ? 'http://localhost:4000' : '';

async function call(path, body, token) {
  const res = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body && JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

export default function Predict({ ball }) {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [message, setMessage] = useState('');
  const [board, setBoard] = useState([]);

  // which over can be predicted now?
  const innings = !ball ? 1 : ball.inningsOver ? (ball.innings === 1 ? 2 : 1) : ball.innings;
  const over = !ball || ball.inningsOver ? 1 : ball.over + 1;

  useEffect(() => {
    call('/api/matches/demo/leaderboard').then(d => setBoard(d.leaderboard)).catch(() => {});
  }, [ball?.overs, ball?.innings]);

  async function enter(path) {
    try {
      const d = await call(`/api/auth/${path}`, form);
      localStorage.setItem('token', d.token);
      setToken(d.token);
      setMessage(`Welcome ${d.user.name}`);
    } catch (e) { setMessage(e.message); }
  }

  async function guess(bucket) {
    try {
      await call('/api/matches/demo/predictions', { innings, over, bucket }, token);
      setMessage(`Saved ${bucket} for over ${over}`);
    } catch (e) {
      setMessage(e.message);
      if (e.message === 'Please log in') { localStorage.removeItem('token'); setToken(null); }
    }
  }

  return (
    <section>
      <h2>Predict</h2>
      {!token ? (
        <div>
          {['name', 'email', 'password'].map(f => (
            <input key={f} aria-label={f} placeholder={f} value={form[f]}
              type={f === 'password' ? 'password' : 'text'}
              onChange={e => setForm({ ...form, [f]: e.target.value })} />
          ))}
          <button onClick={() => enter('signup')}>Sign up</button>
          <button onClick={() => enter('login')}>Log in</button>
        </div>
      ) : over > 5 ? <p>No more overs in this innings.</p> : (
        <div>
          <p>Runs in over {over}, innings {innings}?</p>
          {['0-5', '6-10', '11+'].map(b => <button key={b} onClick={() => guess(b)}>{b}</button>)}
        </div>
      )}
      <p role="status">{message}</p>
      <h2>Leaderboard</h2>
      {board.length === 0 ? <p>No predictions yet.</p> :
        <ol>{board.map((p, i) => <li key={i}>{p.name}: {p.points}</li>)}</ol>}
    </section>
  );
}