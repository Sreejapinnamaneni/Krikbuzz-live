\# Architecture

React -> REST + WebSocket -> one Node server -> Postgres and Groq



\## Reconnect

Every ball has an increasing seq. The client sends its last seq. The server holds new

live balls, sends missed ones from the database, then the held ones, skipping duplicates.



\## Stopping invented stats

The AI only classifies a question. Code calculates all numbers from stored balls.

Unsupported questions are refused.

Commentary: the AI writes template lines per delivery type at startup, and code fills

in names from the ball. It is not a separate AI call per ball, due to free limits.



\## At 100,000 fans

The single small server breaks first: all sockets and broadcasting are in one process.

Reconnect storms would also load the database. Fix: several instances with Redis

pub/sub, a cache of recent balls, and shared rate limits.



\## Trade-offs and limits

\- The demo match pauses after 2 idle minutes to save free database hours.

\- Chat falls back to a word list if the AI is unavailable.

\- Not done: Redis scaling, innings summary.

