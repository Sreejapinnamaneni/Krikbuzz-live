import { useEffect, useState } from 'react';

// On your laptop this previews using your live server's data
const SITE = import.meta.env.DEV ? 'https://krikbuzz-live-6d5n.onrender.com' : location.origin;

async function api(path, body) {
  const res = await fetch(`${SITE}/api${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
    body: body && JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error || 'Please try again'), { status: res.status });
  return data;
}

const label = b => b.wicket ? 'W' : b.wide ? 'wd' : b.runs;
const tone = b => b.wicket ? 'out' : b.runs >= 4 ? 'big' : '';

export default function App() {
  const [balls, setBalls] = useState([]);
  const [chat, setChat] = useState([]);
  const [online, setOnline] = useState(false);
  const [tab, setTab] = useState('Match');
  const [askOpen, setAsk] = useState(false);
  const [signedIn, setSignedIn] = useState(!!localStorage.getItem('token'));

  useEffect(() => {
    let ws, timer, last = 0, stopped = false;
    function connect() {
      ws = new WebSocket(`${SITE.replace('http', 'ws')}/ws?matchId=demo&since=${last}`);
      ws.onopen = () => setOnline(true);
      ws.onmessage = e => {
        const m = JSON.parse(e.data);
        if (m.type === 'chat') setChat(old => [...old, m].slice(-30));
        if (m.type === 'ball' && m.seq > last) {
          last = m.seq;
          setBalls(old => [m, ...old].slice(0, 70));
        }
      };
      ws.onclose = () => { setOnline(false); if (!stopped) timer = setTimeout(connect, 1000); };
    }
    connect();
    return () => { stopped = true; clearTimeout(timer); ws.close(); };
  }, []);

  const s = balls[0];
  const feed = balls.filter(b => b.cycle === s?.cycle && b.innings === s?.innings);
  const thisOver = feed.filter(b => b.over === s?.over).reverse();
  const logout = () => { localStorage.removeItem('token'); setSignedIn(false); };
  const gate = child => signedIn ? child : <Login done={() => setSignedIn(true)} />;

  return (
    <main>
      <header>
        <div className="top">
          <h1>Krikbuzz Live</h1>
          <span role="status">{online ? '● Live' : 'Reconnecting…'}</span>
          {signedIn && <button onClick={logout}>Log out</button>}
        </div>
        {!s ? <p>Getting the match. This can take a minute.</p> : <>
          <p className="score">{s.total}/{s.wickets} <small>{s.overs} of 5 overs</small></p>
          <p>{s.target
            ? s.total >= s.target ? 'Target reached' : s.inningsOver ? 'Chase over' : `Need ${s.target - s.total} from ${30 - s.legal} balls`
            : `First innings, run rate ${s.runRate}`}</p>
          <ul className="over" aria-label="This over">
            {thisOver.map(b => <li key={b.seq} className={tone(b)}>{label(b)}</li>)}
          </ul>
        </>}
      </header>

      <nav>
        {['Match', 'Scorecard', 'Predict', 'Chat'].map(t =>
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </nav>

      {(tab === 'Match' || tab === 'Scorecard') && s && <Live feed={feed} view={tab} />}
      {tab === 'Predict' && <Predict ball={s} gate={gate} logout={logout} />}
      {tab === 'Chat' && gate(<Chat list={chat} logout={logout} />)}

      {askOpen && <div className="window" role="dialog" aria-label="Ask the match">
        <button className="link" onClick={() => setAsk(false)}>Close</button><Ask />
      </div>}
      <button className="fab main" onClick={() => setAsk(!askOpen)}>Ask</button>
    </main>
  );
}

const result = b => b.wicket ? 'OUT' : b.wide ? 'Wide' : b.runs === 6 ? 'SIX' : b.runs === 4 ? 'FOUR' : b.runs === 0 ? 'no run' : b.runs === 1 ? '1 run' : `${b.runs} runs`;

function Live({ feed, view }) {
  const s = feed[0];
  const [who, setWho] = useState(null);
  const [open, setOpen] = useState(false);
  const [voice, setVoice] = useState(false);

  useEffect(() => {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();   // stop first, so turning voice off is instant
    if (!voice) return;
    speechSynthesis.speak(new SpeechSynthesisUtterance(`${result(s)}. ${s.commentary}`));
  }, [s.seq, voice]);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const balls = [...feed].reverse();
  const bat = [...new Set(balls.map(b => b.batter))];
  const bowl = [...new Set(balls.map(b => b.bowler))];
  const stats = (role, name) => {
    const list = balls.filter(b => b[role] === name);
    const legal = list.filter(b => !b.wide).length;
    const runs = list.reduce((t, b) => t + (role === 'batter' ? b.batterRuns : b.runs), 0);
    const wickets = list.filter(b => b.wicket).length;
    return { list, runs, wickets, line: role === 'batter'
      ? `${runs} (${legal})${wickets ? ' out' : ''}`
      : `${wickets}/${runs} in ${Math.floor(legal / 6)}.${legal % 6}` };
  };
  const row = (role, name) => {
    const active = who?.role === role && who.name === name;
    const d = stats(role, name);
    return <li key={name}>
      <button className="player" aria-expanded={active} onClick={() => setWho(active ? null : { role, name })}>
        <span className="avatar">{name[0]}</span>
        <span className="who"><b>{name}</b><small>{role === 'batter' ? 'Batter' : 'Bowler'}{name === s[role] ? ', in play' : ''}</small></span>
        <b>{d.line}</b>
      </button>
      {active && <div className="detail">
        {role === 'batter'
          ? <p>Fours {d.list.filter(b => b.batterRuns === 4).length}, sixes {d.list.filter(b => b.batterRuns === 6).length}, strike rate {Math.round(d.runs * 100 / (d.list.filter(b => !b.wide).length || 1))}</p>
          : <p>Wickets {d.wickets}, runs given {d.runs}</p>}
        <div className="over">{d.list.map(b => <span key={b.seq} className={`dot ${tone(b)}`}>{label(b)}</span>)}</div>
      </div>}
    </li>;
  };
  const kind = s.wicket ? 'wicket' : s.wide ? 'wide' : s.runs === 6 ? 'six' : s.runs === 4 ? 'four' : s.runs === 0 ? 'dot' : 'run';

  return <>
    {view === 'Match' ? <>
      <Ground key={s.seq} kind={kind} ball={s} text={result(s)} />
      <p className="hint">Tap a player to see their innings.</p>
      <ul className="cards">{row('batter', s.batter)}{row('bowler', s.bowler)}
        <li className="umpire"><span className="avatar">U</span><b>Umpire</b><small>{SIGNAL[kind]}</small></li>
      </ul>
    </> : <>
      <h2 className="hint">Batters</h2><ul>{bat.map(n => row('batter', n))}</ul>
      <h2 className="hint">Bowlers</h2><ul>{bowl.map(n => row('bowler', n))}</ul>
    </>}

    <div className="row tools">
      <button onClick={() => setOpen(!open)} aria-expanded={open}>Commentary</button>
      <button className="icon" onClick={() => setVoice(!voice)} aria-pressed={voice}
        aria-label="Voice commentary" title={voice ? 'Turn voice off' : 'Turn voice on'}>{voice ? '🔊' : '🔇'}</button>
    </div>
    {(s.wicket || s.runs >= 4) && !open && <div className={`toast ${tone(s)}`} key={`t${s.seq}`} role="status">
      <b>{result(s)}</b> {s.batter} off {s.bowler}
    </div>}
    {open && <aside aria-label="Commentary">
      <button className="link" onClick={() => setOpen(false)}>Close</button>
      <ul className="feed">{feed.map(b =>
        <li key={b.seq}>
          <b className="num">{b.over - 1}.{b.ball}</b>
          <p>{b.bowler} to {b.batter}, <b>{result(b)}</b>. {b.commentary}</p>
        </li>)}</ul>
    </aside>}
  </>;
}

const SIGNAL = {
  dot: 'No signal', run: 'No signal', four: 'Signals four: arm sweeping',
  six: 'Signals six: both arms up', wide: 'Signals wide: arms stretched', wicket: 'Signals out: finger raised'
};

// Small top view of the ground; the ball travels according to the result
const END = { dot: [0, 0], run: [-55, -8], four: [-145, 10], six: [120, -125], wide: [34, 22], wicket: [0, 22] };

function Ground({ kind, ball, text }) {
  const [x, y] = END[kind];
  const person = (cx, cy, name, colour) => <g>
    <circle cx={cx} cy={cy - 6} r="5" fill={colour} />
    <rect x={cx - 5} y={cy} width="10" height="13" rx="4" fill={colour} />
    <text x={cx} y={cy + 25}>{name}</text>
  </g>;
  return (
    <svg className="ground" viewBox="0 0 320 210" role="img" aria-label={`${ball.bowler} to ${ball.batter}, ${text}`}>
      <ellipse cx="160" cy="105" rx="155" ry="102" fill="#2f7d4f" stroke="white" strokeWidth="2" />
      <rect x="146" y="50" width="28" height="112" rx="3" fill="#d8bd86" />
      {person(160, 52, ball.batter, '#12372b')}
      {person(160, 148, ball.bowler, '#1c4e9e')}
      {person(216, 92, 'Umpire', '#222')}
      <circle className="moving" cx="160" cy="68" r="4" fill="#b3261e" stroke="white"
        style={{ '--x': `${x}px`, '--y': `${y}px` }} />
      <text className="result" x="14" y="22">{text}</text>
    </svg>
  );
}

function Login({ done }) {
  const [isNew, setNew] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const data = await api(`/auth/${isNew ? 'signup' : 'login'}`, Object.fromEntries(new FormData(e.target)));
      localStorage.setItem('token', data.token);
      done();
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{isNew ? 'Join the match' : 'Welcome back'}</h2>
      <p>Create a free account to predict overs and chat.</p>
      {isNew && <label>Your name<input name="name" required /></label>}
      <label>Email<input name="email" type="email" required /></label>
            <label>Password<input name="password" type={show ? 'text' : 'password'} required /></label>
      <button type="button" className="link" aria-pressed={show} onClick={() => setShow(!show)}>
        {show ? 'Hide password' : 'Show password'}
      </button>
      <button className="main" disabled={busy}>{busy ? 'Please wait…' : isNew ? 'Sign up' : 'Log in'}</button>
      <p role="alert">{error}</p>
      <button type="button" className="link" onClick={() => setNew(!isNew)}>
        {isNew ? 'I already have an account' : 'I need an account'}
      </button>
    </form>
  );
}

function Predict({ ball, gate, logout }) {
  const [picks, setPicks] = useState({});
  const [message, setMessage] = useState('');
  const [board, setBoard] = useState([]);
  const innings = !ball ? 1 : ball.inningsOver ? (ball.innings === 1 ? 2 : 1) : ball.innings;
  const over = !ball || ball.inningsOver ? 1 : ball.over + 1;
  const key = `${ball?.cycle}-${innings}-${over}`;

  useEffect(() => {
    api('/matches/demo/leaderboard').then(d => setBoard(d.leaderboard)).catch(() => {});
  }, [ball?.overs, ball?.innings]);

  async function pick(bucket) {
    try {
      await api('/matches/demo/predictions', { innings, over, bucket });
      setPicks({ ...picks, [key]: bucket });
      setMessage(`Locked in ${bucket} runs for over ${over}`);
    } catch (e) {
      if (e.status === 401) logout();
      setMessage(e.message);
    }
  }

  return <>
    {gate(over > 5
      ? <p className="panel">Predictions reopen next innings.</p>
      : <section className="panel">
          <h2>How many runs in over {over}?</h2>
          <p>Exact range earns 10 points, one range away earns 3.</p>
          <div className="row">
            {['0-5', '6-10', '11+'].map(b =>
              <button key={b} aria-pressed={picks[key] === b} disabled={!!picks[key]} onClick={() => pick(b)}>{b}</button>)}
          </div>
          <p role="status">{message}</p>
        </section>)}
    <section className="panel">
      <h2>Top fans</h2>
      {board.length === 0 ? <p>No scores yet. Make the first pick.</p>
        : <ol>{board.map((p, i) => <li key={i}><span>{p.name}</span><b>{p.points}</b></li>)}</ol>}
    </section>
  </>;
}

function Chat({ list, logout }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  async function send(e) {
    e.preventDefault();
    try {
      await api('/matches/demo/chat', { text });
      setText(''); setError('');
    } catch (err) {
      if (err.status === 401) logout();
      setError(err.message);
    }
  }

  return (
    <section className="panel">
      <h2>Fan chat</h2>
      <div aria-live="polite">
        {list.length === 0 && <p>No messages since you joined. Say hello.</p>}
        {list.map((m, i) => <p key={i}><b>{m.name}</b> {m.text}</p>)}
      </div>
      <form className="row" onSubmit={send}>
        <input aria-label="Message" placeholder="Type a message" maxLength="300" required
          value={text} onChange={e => setText(e.target.value)} />
        <button className="main">Send</button>
      </form>
      <p role="alert">{error}</p>
    </section>
  );
}

function Ask() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');

  async function ask(q) {
    setQuestion(q); setAnswer('Checking the scorebook…');
    try { setAnswer((await api('/matches/demo/ask', { question: q })).answer); }
    catch (e) { setAnswer(e.message); }
  }
    function listen() {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) return setAnswer('Voice input is not supported here. Please type.');
    const mic = new Speech();
    mic.lang = 'en-IN';
    mic.onresult = e => ask(e.results[0][0].transcript);
    mic.onerror = () => setAnswer('I could not hear you. Allow the microphone and try again.');
    setAnswer('Listening…');
    mic.start();
  }
  return (
    <section className="panel">
      <h2>Ask the match</h2>
      <div className="chips">
        {['Who is the top scorer?', 'What is the score?', 'How many wickets have fallen?'].map(q =>
          <button key={q} onClick={() => ask(q)}>{q}</button>)}
      </div>
      <form className="row" onSubmit={e => { e.preventDefault(); ask(question); }}>
        <input aria-label="Your question" placeholder="Or type your own" required
          value={question} onChange={e => setQuestion(e.target.value)} />
	                 <button type="button" className="mic" onClick={listen} aria-label="Ask by voice" title="Ask by voice">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <rect x="9" y="3" width="6" height="12" rx="3" />
            <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
          </svg>
        </button>      
<button className="main">Ask</button>
      </form>
      <p className="answer" role="status">{answer}</p>
    </section>
  );
}
