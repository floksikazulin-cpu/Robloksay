const express = require('express');
const router = express.Router();
const db = require('./database');
const { v4: uuidv4 } = require('uuid');

// Регистрация
router.post('/register', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  
  try {
    const stmt = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)');
    stmt.run(username, password);
    res.json({ success: true, message: 'User registered' });
  } catch (error) {
    res.status(400).json({ error: 'Username already exists' });
  }
});

// Вход
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  const user = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, password);
  
  if (user) {
    res.json({ success: true, userId: user.id, username: user.username });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

// Получить все игры
router.get('/games', (req, res) => {
  const games = db.prepare('SELECT g.*, u.username as creator_name FROM games g JOIN users u ON g.creator_id = u.id ORDER BY g.created_at DESC').all();
  res.json(games);
});

// Создать игру
router.post('/games', (req, res) => {
  const { title, creatorId, levelData } = req.body;
  
  try {
    const stmt = db.prepare('INSERT INTO games (title, creator_id, level_data) VALUES (?, ?, ?)');
    const result = stmt.run(title, creatorId, JSON.stringify(levelData));
    res.json({ success: true, gameId: result.lastInsertRowid });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create game' });
  }
});

// Получить игру по ID
router.get('/games/:id', (req, res) => {
  const game = db.prepare('SELECT * FROM games WHERE id = ?').get(req.params.id);
  
  if (game) {
    res.json(game);
  } else {
    res.status(404).json({ error: 'Game not found' });
  }
});

module.exports = router;