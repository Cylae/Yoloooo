const express = require('express');
const router = express.Router();
const db = require('../database');
const { authenticateJWT } = require('./users');

// RBAC Middleware
const requireAdminOrMod = (req, res, next) => {
    if (req.user.role === 'Admin' || req.user.role === 'Moderator') {
        next();
    } else {
        res.status(403).json({ error: 'Forbidden. Admin or Moderator access required.' });
    }
};

const requireAdmin = (req, res, next) => {
    if (req.user.role === 'Admin') {
        next();
    } else {
        res.status(403).json({ error: 'Forbidden. Admin access required.' });
    }
};

// Log action helper
function logAction(adminId, action, targetId, details) {
    db.prepare('INSERT INTO audit_logs (admin_id, action, target_id, details) VALUES (?, ?, ?, ?)').run(adminId, action, targetId, details);
}

// GET /admin/users
router.get('/users', authenticateJWT, requireAdminOrMod, (req, res) => {
    try {
        const users = db.prepare('SELECT id, username, role, user_class, uploaded, downloaded, warnings, is_banned FROM users').all();
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

// POST /admin/users/:id/ban
router.post('/users/:id/ban', authenticateJWT, requireAdminOrMod, (req, res) => {
    const targetId = req.params.id;
    const { reason } = req.body;
    try {
        const targetUser = db.prepare('SELECT role FROM users WHERE id = ?').get(targetId);
        if (!targetUser) return res.status(404).json({ error: 'User not found' });
        if (targetUser.role === 'Admin' && req.user.role !== 'Admin') {
            return res.status(403).json({ error: 'Moderators cannot ban Admins.' });
        }

        db.prepare('UPDATE users SET is_banned = 1 WHERE id = ?').run(targetId);
        logAction(req.user.id, 'BAN_USER', targetId, reason || 'No reason provided');
        res.json({ message: 'User banned successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to ban user' });
    }
});

// POST /admin/users/:id/warn
router.post('/users/:id/warn', authenticateJWT, requireAdminOrMod, (req, res) => {
    const targetId = req.params.id;
    const { reason } = req.body;
    try {
        const targetUser = db.prepare('SELECT role FROM users WHERE id = ?').get(targetId);
        if (!targetUser) return res.status(404).json({ error: 'User not found' });
        if (targetUser.role === 'Admin' && req.user.role !== 'Admin') {
            return res.status(403).json({ error: 'Moderators cannot warn Admins.' });
        }

        db.prepare('UPDATE users SET warnings = warnings + 1 WHERE id = ?').run(targetId);
        logAction(req.user.id, 'WARN_USER', targetId, reason || 'No reason provided');
        res.json({ message: 'User warned successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to warn user' });
    }
});

// POST /admin/users/:id/promote
router.post('/users/:id/promote', authenticateJWT, requireAdmin, (req, res) => {
    const targetId = req.params.id;
    const { newClass, newRole } = req.body;

    let updates = [];
    let params = [];
    if (newClass) {
        updates.push('user_class = ?');
        params.push(newClass);
    }
    if (newRole) {
        updates.push('role = ?');
        params.push(newRole);
    }
    params.push(targetId);

    if (updates.length === 0) return res.status(400).json({ error: 'Nothing to update' });

    const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
    try {
        db.prepare(sql).run(...params);
        logAction(req.user.id, 'PROMOTE_USER', targetId, `Class: ${newClass}, Role: ${newRole}`);
        res.json({ message: 'User promoted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to promote user' });
    }
});

// GET /admin/torrents
router.get('/torrents', authenticateJWT, requireAdminOrMod, (req, res) => {
    try {
        const torrents = db.prepare('SELECT * FROM torrents').all();
        res.json(torrents);
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

// POST /admin/torrents/:id/delete
router.post('/torrents/:id/delete', authenticateJWT, requireAdminOrMod, (req, res) => {
    const targetId = req.params.id;
    const { reason } = req.body;

    // In a real system, we'd also delete associated peers and files.
    try {
        db.prepare('DELETE FROM torrents WHERE id = ?').run(targetId);
        logAction(req.user.id, 'DELETE_TORRENT', targetId, reason || 'No reason provided');
        res.json({ message: 'Torrent deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete torrent' });
    }
});

// POST /admin/invites/generate
router.post('/invites/generate', authenticateJWT, requireAdmin, (req, res) => {
    const inviteCode = require('crypto').randomBytes(8).toString('hex');
    try {
        db.prepare('INSERT INTO invites (invite_code, inviter_id) VALUES (?, ?)').run(inviteCode, req.user.id);
        logAction(req.user.id, 'GENERATE_INVITE', null, `Code: ${inviteCode}`);
        res.json({ message: 'Invite generated', invite_code: inviteCode });
    } catch (err) {
        res.status(500).json({ error: 'Failed to generate invite' });
    }
});

// GET /admin/logs
router.get('/logs', authenticateJWT, requireAdmin, (req, res) => {
    try {
        const logs = db.prepare(`
            SELECT l.id, l.action, l.target_id, l.details, l.created_at, u.username as admin
            FROM audit_logs l
            JOIN users u ON l.admin_id = u.id
            ORDER BY l.created_at DESC
        `).all();
        res.json(logs);
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
});

module.exports = router;
