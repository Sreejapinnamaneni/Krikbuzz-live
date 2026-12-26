# Architecture

## Block diagram
```mermaid
flowchart TB
  Fan["Fan's browser (React)"]
  subgraph Server["Node server on Render"]
    API["REST API (Express)"]
    Hub["WebSocket hub"]
    Sim["Ball simulator"]
    AI["AI features: commentary, Ask, moderation"]
  end
  DB[("Postgres on Neon")]
  Groq["Groq language model"]
  Fan -- "login, predict, chat, ask" --> API
  Hub -- "balls and chat" --> Fan
  Sim --> DB
  Sim --> Hub
  API --> DB
  API --> Hub
  API --> AI
  Sim --> AI
  AI --> Groq
```

## Flow of one ball
1. The simulator reads the last ball and creates the next one with `seq + 1`.
2. It adds a commentary line and saves the ball.
3. The hub sends it to every fan of the match.
4. At the end of an over, predictions are scored.

## Reconnect
The client remembers its last `seq` and reconnects with `since=<seq>`.
The server holds new balls, sends the missed ones from the database, then sends the held ones
without duplicates.

## Data model
| Table | Purpose | Key rule |
|---|---|---|
| users | accounts and roles | unique email |
| matches | match list | id `demo` |
| balls | every delivery | unique `(match_id, seq)` |
| predictions | fans' picks | one per user, match, replay, innings and over |
| chat_messages | chat history | linked to user and match |

## Security
Passwords are hashed with bcrypt. Login returns a signed token valid for 7 days.
The server checks the admin role for `simulate`. Secrets are kept in environment variables.

## How invented stats are prevented
- **Ask the match:** code calculates the figures and gives them to the AI as its only facts.
  Unrelated questions, and answers with numbers not in the facts, are refused.
  Limit: this does not prove that a number belongs to the right player.
- **Commentary:** when the server starts, the AI writes lines for each type of ball.
  Code fills in the player names. It is not a new AI call for every ball, because of free limits.

## What breaks first at 100,000 fans
The single small server: every socket and broadcast is in one process.
A mass reconnect would also load the database. The next step is several instances with Redis
pub/sub, a cache of recent balls and a shared rate limiter.

## Trade-offs and known limits
- The demo match pauses after 2 idle minutes to save free database hours.
- If the AI is unavailable, chat relies on a small word list, so some abuse may pass.
- The chat rate limit is held in one server's memory.
- "Ask the match" has no rate limit of its own.
- Older replays are deleted to save space.
- Not built: Redis scaling, innings summary, push notifications, offline mode, contract tests.
