import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from './db.js';

export const auth = Router();

// Sends back a token (like an entry pass) and the user
function reply(res, u) {
  const user = { id: u.id, email: u.email, name: u.name, role: u.role };
  const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user });
}

auth.post('/signup', async (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !password || !name) return res.status(400).json({ error: 'All fields are required' });
  const hash = await bcrypt.hash(password, 10);   // scramble the password
  const result = await db.query(
    'INSERT INTO users (email, password_hash, name) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING *',
    [email.toLowerCase(), hash, name]
  );
  if (!result.rows[0]) return res.status(409).json({ error: 'Email already registered' });
  reply(res, result.rows[0]);
});

auth.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const result = await db.query('SELECT * FROM users WHERE email=$1', [String(email).toLowerCase()]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(String(password), user.password_hash)))
    return res.status(401).json({ error: 'Wrong email or password' });
  reply(res, user);
});