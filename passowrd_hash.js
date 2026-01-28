const express = require('express');
const { Pool } = require('pg');
const crypto = require('crypto');

const app = express();
const port = 3000;

app.use(express.json());

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'test',
  user: 'postgres',
  password: 'postgres',
});

app.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'username, email, password 為必填' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto
      .createHash('sha256')
      .update(salt + password)
      .digest('hex');

    const password_hash = `${salt}:${hash}`;

    const result = await pool.query(
      'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email, created_at',
      [username, email, password_hash],
    );

    res.status(201).json({
      message: '註冊成功',
      user: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'email, password 為必填' });
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length == 0) {
      return res.status(401).json({ err: '帳號或密碼錯誤' });
    }

    const user = result.rows[0];

    const [salt, storedHash] = user.password_hash.split(':');

    const test = crypto
      .createHash('sha256')
      .update(salt + password)
      .digest('hex');

    if (test === storedHash) {
      res.status(200).json({
        message: '登入成功',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          created_at: user.created_at,
        },
      });
    } else {
      return res.status(401).json({ err: '帳號或密碼錯誤' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, (req, res) => {
  console.log(`Server running at http://localhost:${port}`);
});
