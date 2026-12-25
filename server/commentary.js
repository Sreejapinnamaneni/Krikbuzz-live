const lines = {   // backup lines, replaced by AI lines when ready
  dot: ['{bowler} keeps {batter} quiet.'],
  run: ['{batter} works it away off {bowler}.'],
  four: ['FOUR! {batter} finds the rope off {bowler}.'],
  six: ['SIX! {batter} launches {bowler}.'],
  wicket: ['WICKET! {bowler} gets {batter}.'],
  wide: ['Wide from {bowler}.']
};

export async function loadCommentary() {
  for (const kind of Object.keys(lines)) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        body: JSON.stringify({
          model: 'openai/gpt-oss-20b', reasoning_effort: 'low', max_completion_tokens: 600,
          messages: [{ role: 'user', content: `Write 5 different one-line cricket commentary sentences for this delivery type: ${kind} (run means 1 to 3 runs). Use the placeholders {batter} and {bowler}. No numbers, scores, or facts about the match. One per line, no numbering.` }]
        }),
        signal: AbortSignal.timeout(8000)
      });
      const data = await r.json();
      console.log('Groq', kind, r.status, data.error?.message || 'ok');
      const text = data.choices?.[0]?.message?.content || '';
      const good = text.split('\n').map(s => s.trim()).filter(s => s.includes('{') && !/\d/.test(s));
      if (good.length) lines[kind] = good;
        } catch (e) { console.log('Groq failed', e.message); }} catch {}   // keep the backup line
  }
}

export function comment(b) {
  const kind = b.wicket ? 'wicket' : b.wide ? 'wide' : b.runs === 6 ? 'six'
    : b.runs === 4 ? 'four' : b.runs === 0 ? 'dot' : 'run';
  const list = lines[kind];
  return list[b.seq % list.length].replaceAll('{batter}', b.batter).replaceAll('{bowler}', b.bowler);
}