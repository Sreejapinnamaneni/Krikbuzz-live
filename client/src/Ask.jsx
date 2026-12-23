import { useState } from 'react';

const API = import.meta.env.DEV ? 'http://localhost:4000' : '';

export default function Ask() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');

  async function submit() {
    setAnswer('Thinking...');
    try {
      const res = await fetch(`${API}/api/matches/demo/ask`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      });
      const data = await res.json();
      setAnswer(data.answer || data.error);
    } catch { setAnswer('Network problem, try again.'); }
  }

  return (
    <section>
      <h2>Ask the match</h2>
      <input aria-label="Your question" placeholder="Who is the top scorer?" value={question}
        onChange={e => setQuestion(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} />
      <button onClick={submit}>Ask</button>
      <p role="status">{answer}</p>
    </section>
  );
}