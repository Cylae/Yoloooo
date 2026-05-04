const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { JWT_SECRET } = require('./auth');

// Middleware to protect routes using cookies and token_version
const authenticateJWT = (req, res, next) => {
    // Also accept Bearer token for API compatibility if needed, but prefer cookie
    let token = req.cookies && req.cookies.jwt;
    if (!token && req.headers.authorization) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
        jwt.verify(token, JWT_SECRET, (err, decodedUser) => {
            if (err) return res.sendStatus(403);

            // Check token version against DB to ensure it hasn't been invalidated
            try {
                const row = db.prepare('SELECT token_version FROM users WHERE id = ?').get(decodedUser.id);
                if (!row || row.token_version !== decodedUser.token_version) {
                    return res.sendStatus(403); // Invalidated
                }
                req.user = decodedUser;
                next();
            } catch (err) {
                return res.sendStatus(500);
            }
        });
    } else {
        res.sendStatus(401);
    }
};

// GET /profile
router.get('/profile', authenticateJWT, (req, res) => {
    try {
        const user = db.prepare('SELECT id, username, role, user_class, uploaded, downloaded, seedbonus, passkey, created_at FROM users WHERE id = ?').get(req.user.id);
        if (!user) return res.status(500).json({ error: 'User not found' });

        let ratio = 0;
        if (user.downloaded > 0) {
            ratio = user.uploaded / user.downloaded;
        } else if (user.uploaded > 0) {
            ratio = 'Inf';
        }

        res.json({ ...user, ratio });
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

// POST /passkey/reset
router.post('/passkey/reset', authenticateJWT, (req, res) => {
    const newPasskey = crypto.randomBytes(16).toString('hex');
    try {
        db.prepare('UPDATE users SET passkey = ?, token_version = token_version + 1 WHERE id = ?').run(newPasskey, req.user.id);
        res.clearCookie('jwt');
        res.json({ message: 'Passkey reset successful. Sessions invalidated.', passkey: newPasskey });
    } catch (err) {
        res.status(500).json({ error: 'Failed to reset passkey' });
    }
});

module.exports = router;
module.exports.authenticateJWT = authenticateJWT;
