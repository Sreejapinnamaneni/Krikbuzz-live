import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import 'dotenv/config';
import { auth } from './auth.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/auth', auth);
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const server = createServer(app);
const port = process.env.PORT || 4000;
server.listen(port, () => console.log(`Server running on port ${port}`));