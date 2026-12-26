# Code guide

## Server (`server/`)
| File | What it does |
|---|---|
| index.js | Starts Express, the WebSocket hub and the simulator; serves the built screen |
| db.js | Shared database connection pool |
| schema.js | Creates the tables; run once |
| auth.js | Sign up and login |
| middleware.js | Checks the login token and admin role |
| matches.js | Lists the match routes |
| simulator.js | Creates balls, saves them and handles admin `simulate` |
| hub.js | Sends live data and replays missed balls |
| predictions.js | Locks and scores predictions; builds the leaderboard |
| chat.js | Rate limit, moderation and chat broadcast |
| commentary.js | Gets AI commentary lines and fills in names |
| ask.js | Builds match facts and answers questions |
| testdb.js | Quick database connection check |
| tests/ | Unit test and 50-client live test |

## Client (`client/src/`)
| File | What it does |
|---|---|
| App.jsx | The screen: live connection, score, players, commentary, login, predict, chat, ask |
| index.css | Layout, colours and animation |
| main.jsx | Loads the app into the page |

## API
| Method and path | Purpose | Login |
|---|---|---|
| GET /api/health | Server status | No |
| POST /api/auth/signup, /login | Get a token | No |
| GET /api/matches | List matches | No |
| GET /api/matches/:id/balls?since= | Balls after a sequence number | No |
| POST /api/matches/:id/predictions | Save a pick | Yes |
| GET /api/matches/:id/leaderboard | Top fans | No |
| POST /api/matches/:id/chat | Send a message | Yes |
| POST /api/matches/:id/ask | Ask a question | No |
| POST /api/matches/:id/simulate | Bowl one ball | Admin |
| WS /ws?matchId=&since= | Live balls and chat | No |
