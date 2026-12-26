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

## Run locally
1. Create `server/.env` with `DATABASE_URL`, `JWT_SECRET` and `GROQ_API_KEY`.
2. `cd server`, then `npm install`, `node schema.js`, `node index.js`
3. `cd client`, then `npm install`, `npm run dev`

The screen in development mode reads data from the live server.
Use a separate database for local server work, so two simulators don't write together.

## Tests (run inside `server/`)
- `node --test tests/unit.test.js` checks ball numbering and legal-ball counting.
- `node tests/live.js` connects 50 clients to the live site.

## Use of AI tools
Claude was used to plan the architecture, write much of the code and documents, and debug.
I ran and deployed the project, read the logs and tested the features.
