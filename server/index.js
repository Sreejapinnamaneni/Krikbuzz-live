import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { auth } from './auth.js';
import { matches } from './matches.js';
import { startSimulator, touch } from './simulator.js';
import { startHub, broadcast } from './hub.js';
import { fileURLToPath } from 'url';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', auth);
app.use('/api/matches', (req, res, next) => { touch(); next(); });  // someone is using the match
app.use('/api/matches', matches);

app.use(express.static(fileURLToPath(new URL('../client/dist', import.meta.url))));
const server = createServer(app);
const port = process.env.PORT || 4000;
server.listen(port, () => console.log(`Server running on port ${port}`));

startHub(server);
startSimulator(ball => broadcast('demo', ball));