const express = require('express');
const router = express.Router();
const db = require('../database');
const { authenticateJWT } = require('./users');

// GET /forums (List topics)
router.get('/', authenticateJWT, (req, res) => {
    try {
        const topics = db.prepare(`
            SELECT f.id, f.title, f.created_at, u.username as creator
            FROM forum_topics f
            JOIN users u ON f.creator_id = u.id
            ORDER BY f.created_at DESC
        `).all();
        res.json(topics);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch topics' });
    }
});

// POST /forums (Create topic)
router.post('/', authenticateJWT, (req, res) => {
    const { title, content } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content required' });

    try {
        const topicTransaction = db.transaction(() => {
            const topicResult = db.prepare('INSERT INTO forum_topics (title, creator_id) VALUES (?, ?)').run(title, req.user.id);
            const topicId = topicResult.lastInsertRowid;

            db.prepare('INSERT INTO forum_posts (topic_id, author_id, content) VALUES (?, ?, ?)').run(topicId, req.user.id, content);
            return topicId;
        });

        const topicId = topicTransaction();
        res.status(201).json({ message: 'Topic created', id: topicId });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create topic' });
    }
});

// GET /forums/:id (Get topic and its posts)
router.get('/:id', authenticateJWT, (req, res) => {
    const topicId = req.params.id;
    try {
        const topic = db.prepare('SELECT * FROM forum_topics WHERE id = ?').get(topicId);
        if (!topic) return res.status(404).json({ error: 'Topic not found' });

        const posts = db.prepare(`
            SELECT p.id, p.content, p.created_at, u.username as author
            FROM forum_posts p
            JOIN users u ON p.author_id = u.id
            WHERE p.topic_id = ?
            ORDER BY p.created_at ASC
        `).all(topicId);

        res.json({ topic, posts });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch posts' });
    }
});

// POST /forums/:id/reply (Reply to topic)
router.post('/:id/reply', authenticateJWT, (req, res) => {
    const topicId = req.params.id;
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Content required' });

    try {
        db.prepare('INSERT INTO forum_posts (topic_id, author_id, content) VALUES (?, ?, ?)').run(topicId, req.user.id, content);
        res.status(201).json({ message: 'Reply posted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to reply' });
    }
});

module.exports = router;
