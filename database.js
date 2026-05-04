const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.resolve(__dirname, 'tracker.db');
const db = new Database(dbPath);

console.log('Connected to the SQLite database via better-sqlite3.');

// Enable Write-Ahead Logging for massively concurrent reads/writes
db.pragma('journal_mode = WAL');
// Enable foreign keys
db.pragma('foreign_keys = ON');
// Set busy timeout so it waits rather than throwing SQLITE_BUSY instantly
db.pragma('busy_timeout = 5000');

function initDB() {
    // Users Table
    db.exec(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        passkey TEXT UNIQUE NOT NULL,
        two_factor_secret TEXT,
        token_version INTEGER DEFAULT 0,
        role TEXT DEFAULT 'User', -- User, Moderator, Admin
        user_class TEXT DEFAULT 'User', -- User, PowerUser, VIP
        uploaded INTEGER DEFAULT 0,
        downloaded INTEGER DEFAULT 0,
        seedbonus INTEGER DEFAULT 0,
        warnings INTEGER DEFAULT 0,
        is_banned BOOLEAN DEFAULT 0,
        is_shadow_banned BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Torrents Table
    db.exec(`CREATE TABLE IF NOT EXISTS torrents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        info_hash TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        uploader_id INTEGER,
        seeders INTEGER DEFAULT 0,
        leechers INTEGER DEFAULT 0,
        completed INTEGER DEFAULT 0,
        is_approved BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(uploader_id) REFERENCES users(id)
    )`);

    // Peers Table
    db.exec(`CREATE TABLE IF NOT EXISTS peers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        torrent_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        peer_id TEXT NOT NULL,
        ip TEXT NOT NULL,
        port INTEGER NOT NULL,
        uploaded INTEGER DEFAULT 0,
        downloaded INTEGER DEFAULT 0,
        left INTEGER DEFAULT 0,
        last_action_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(torrent_id, peer_id),
        FOREIGN KEY(torrent_id) REFERENCES torrents(id),
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    // Invites Table
    db.exec(`CREATE TABLE IF NOT EXISTS invites (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invite_code TEXT UNIQUE NOT NULL,
        inviter_id INTEGER NOT NULL,
        invitee_id INTEGER,
        is_used BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(inviter_id) REFERENCES users(id),
        FOREIGN KEY(invitee_id) REFERENCES users(id)
    )`);

    // Forums - Topics
    db.exec(`CREATE TABLE IF NOT EXISTS forum_topics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        creator_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(creator_id) REFERENCES users(id)
    )`);

    // Forums - Posts
    db.exec(`CREATE TABLE IF NOT EXISTS forum_posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        topic_id INTEGER NOT NULL,
        author_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(topic_id) REFERENCES forum_topics(id),
        FOREIGN KEY(author_id) REFERENCES users(id)
    )`);

    // Chat
    db.exec(`CREATE TABLE IF NOT EXISTS chat_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        message TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    // Logs
    db.exec(`CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT NOT NULL,
        admin_id INTEGER,
        target_id INTEGER,
        details TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(admin_id) REFERENCES users(id)
    )`);

    console.log('Database tables initialized.');
}

async function seedDB() {
    const row = db.prepare('SELECT id FROM users WHERE id = 1').get();
    if (!row) {
        const argon2 = require('argon2');
        const crypto = require('crypto');

        try {
            const passwordHash = await argon2.hash('adminpassword');
            const passkey = crypto.randomBytes(16).toString('hex');

            db.prepare(`INSERT INTO users (id, username, password_hash, passkey, role, user_class)
                    VALUES (1, 'SystemAdmin', ?, ?, 'Admin', 'VIP')`)
               .run(passwordHash, passkey);

            console.log('Genesis user created.');

            db.prepare("INSERT INTO invites (invite_code, inviter_id, is_used) VALUES ('genesis-invite', 1, 0)").run();
            console.log('Genesis invite code created: genesis-invite');

        } catch (hashErr) {
            console.error('Failed to hash genesis password', hashErr);
        }
    }
}

initDB();
// export seedDB so tests can await it. In normal boot, it runs async without blocking app boot right away,
// but for tests we need it blocking. For tests it's better to explicitly wait for it.
module.exports = db;
module.exports.seedDB = seedDB;
