\# Krikbuzz Live

Real-time cricket match centre.

Live: https://krikbuzz-live-6d5n.onrender.com



\## Features

Live scoreboard and ball feed over WebSocket, replay on reconnect, over predictions

and leaderboard, moderated fan chat, ball commentary, "Ask the match".



\## Stack

React (Vite), Node, Express, ws, Postgres (Neon), Groq, Render.



\## Run locally

1\. Create server/.env with DATABASE\_URL, JWT\_SECRET, GROQ\_API\_KEY

2\. cd server \&\& npm install \&\& node schema.js \&\& node index.js

3\. cd client \&\& npm install \&\& npm run dev



\## Tests (from server/)

\- node --test tests/unit.test.js

\- node tests/live.js (50 clients against the live site)

