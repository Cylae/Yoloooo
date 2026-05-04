const express = require('express');
const router = express.Router();
const db = require('../database');
const { authenticateJWT } = require('./users');

// GET /chat
router.get('/', authenticateJWT, (req, res) => {
    try {
        const messages = db.prepare(`
            SELECT c.id, c.message, c.created_at, u.username, u.user_class
            FROM chat_messages c
            JOIN users u ON c.user_id = u.id
            ORDER BY c.created_at DESC LIMIT 50
        `).all();
        res.json(messages.reverse());
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
});

// POST /chat
router.post('/', authenticateJWT, (req, res) => {
    const { message } = req.body;
    if (!message || message.trim().length === 0) return res.status(400).json({ error: 'Message cannot be empty' });

    // Basic XSS prevention happens on frontend via React/textContent, but good to sanitize here too.
    const safeMessage = message.trim().substring(0, 500); // limit length

    try {
        const result = db.prepare('INSERT INTO chat_messages (user_id, message) VALUES (?, ?)').run(req.user.id, safeMessage);
        res.status(201).json({ message: 'Message posted', id: result.lastInsertRowid });
    } catch (err) {
        res.status(500).json({ error: 'Failed to post message' });
    }
});

module.exports = router;
