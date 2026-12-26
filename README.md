# Krikbuzz Live

A real-time cricket match centre built for India AI Open 2026, Round 2.

**Live app:** https://krikbuzz-live-6d5n.onrender.com
**Health check:** https://krikbuzz-live-6d5n.onrender.com/api/health

## Documents
- [Architecture](ARCHITECTURE.md)
- [User manual](USER_MANUAL.md)
- [Code guide](CODE_GUIDE.md)

## Features
Live score and ball-by-ball feed, replay after reconnect, over predictions with a leaderboard,
moderated fan chat, AI-written commentary, "Ask the match" by text or voice.

## Tech stack
React (Vite), Node, Express, ws, Postgres (Neon), Groq, Render.

## Test logins (demo accounts only)
| Role | Email | Password |
|---|---|---|
| Fan | test@example.com | test1234 |
| Admin | admin@krikbuzz.demo | KrikDemo-2026 |

## Feature status
| Feature | Status |
|---|---|
| M1 Auth and roles | Done |
| M2 Live feed and scoreboard | Done |
| M3 Realtime and replay | Done |
| M4 Predictions and leaderboard | Done |
| M5 Fan chat, rate limit, moderation | Done (word list fallback if AI is down) |
| M6 AI commentary and Ask | Done, commentary uses AI-written lines per delivery type |
| M7 Product quality | Basic states and labels |
| Bonus: voice "Ask the match" | Done (best in Chrome) |
| G1 Redis scaling, G2 innings summary, push, offline PWA | Not done |

## Setup
1. Copy `server/.env.example` to `server/.env` and fill in the values.
2. `cd server`, then `npm install`, `node schema.js`, `node index.js`
3. `cd client`, then `npm install`, `npm run dev`

The screen in development mode reads data from the live server.

## Tests (run inside `server/`)
- `node --test tests/unit.test.js` checks ball numbering and legal-ball counting.
- `node tests/live.js` connects 50 clients to the live site.

## AI usage log
| Area | How AI helped | What I checked |
|---|---|---|
| Planning | Claude suggested the architecture and build order | Followed it step by step |
| Code and documents | Claude wrote much of it | Ran, deployed and tried features |
| Debugging | Claude explained errors | Read the Render logs and applied fixes |
| Inside the app | Groq writes commentary, moderates chat, answers questions | Figures are calculated in code |
