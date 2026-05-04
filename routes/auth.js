const express = require('express');
const router = express.Router();
const argon2 = require('argon2');
const jwt = require('jsonwebtoken');
const { authenticator } = require('@otplib/preset-default');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const db = require('../database');
const LRUStore = require('../utils/lruStore');

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-change-in-prod';

// Strict Rate Limiting
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // Limit each IP to 10 requests per windowMs
    store: new LRUStore({ maxKeys: 10000, windowMs: 15 * 60 * 1000 }), // Cap tracked IPs to 10k to prevent OOM
    message: { error: 'Too many requests from this IP, please try again after 15 minutes' }
});

router.use(authLimiter);

// Helper to generate a random 32-char hex passkey
function generatePasskey() {
    return crypto.randomBytes(16).toString('hex');
}

// POST /register
// Expects: username, password, invite_code
router.post('/register', async (req, res) => {
    const { username, password, invite_code } = req.body;

    if (!username || !password || !invite_code) {
        return res.status(400).json({ error: 'Username, password, and invite_code are required.' });
    }

    try {
        const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
        const passkey = generatePasskey();
        const twoFactorSecret = authenticator.generateSecret();

        // better-sqlite3 handles transactions synchronously and safely
        const registerTransaction = db.transaction(() => {
            const invite = db.prepare('SELECT id, inviter_id, is_used FROM invites WHERE invite_code = ?').get(invite_code);
            if (!invite || invite.is_used) {
                throw new Error('Invalid or used invite code.');
            }

            const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
            if (existingUser) {
                throw new Error('Username already taken.');
            }

            const insertResult = db.prepare(`INSERT INTO users (username, password_hash, passkey, two_factor_secret) VALUES (?, ?, ?, ?)`).run(username, passwordHash, passkey, twoFactorSecret);
            const newUserId = insertResult.lastInsertRowid;

            db.prepare('UPDATE invites SET is_used = 1, invitee_id = ? WHERE id = ?').run(newUserId, invite.id);

            return newUserId;
        });

        const newUserId = registerTransaction();

        res.status(201).json({
            message: 'Registration successful.',
            user: {
                id: newUserId,
                username,
                passkey,
                twoFactorSecret
            }
        });
    } catch (err) {
        if (err.message === 'Invalid or used invite code.' || err.message === 'Username already taken.') {
            return res.status(400).json({ error: err.message });
        }
        res.status(500).json({ error: 'Internal server error.' });
    }
});


// POST /login
// Expects: username, password, token (2FA token, optional if not enabled? let's enforce if they have one)
router.post('/login', async (req, res) => {
    const { username, password, token } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required.' });
    }

    try {
        const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

        if (!user) return res.status(401).json({ error: 'Invalid username or password.' });
        if (user.is_banned) return res.status(403).json({ error: 'Account is banned.' });

        const match = await argon2.verify(user.password_hash, password);
        if (!match) return res.status(401).json({ error: 'Invalid username or password.' });

        // Enforce 2FA on all logins
        if (!user.two_factor_secret) {
            return res.status(500).json({ error: 'Account misconfiguration: 2FA secret missing.' });
        }
        if (!token) {
            return res.status(401).json({ error: '2FA token required.' });
        }
        const isValid2FA = authenticator.check(token, user.two_factor_secret);
        if (!isValid2FA) {
            return res.status(401).json({ error: 'Invalid 2FA token.' });
        }

        // Generate JWT with token_version for instant invalidation
        const jwtToken = jwt.sign(
            { id: user.id, username: user.username, role: user.role, class: user.user_class, token_version: user.token_version },
            JWT_SECRET,
            { expiresIn: '15m' }
        );

        // Set HttpOnly, Secure, SameSite cookie
        res.cookie('jwt', jwtToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // Use secure in prod (HTTPS)
            sameSite: 'strict',
            maxAge: 15 * 60 * 1000 // 15 minutes
        });

        res.json({
            message: 'Login successful.',
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                passkey: user.passkey
            }
        });
    } catch (err) {
        res.status(500).json({ error: 'Database or verification error.' });
    }
});

module.exports = router;
module.exports.JWT_SECRET = JWT_SECRET;
