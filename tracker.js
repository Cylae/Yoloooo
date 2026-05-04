const express = require('express');
const router = express.Router();
const bencode = require('bencode');
const { rateLimit } = require('express-rate-limit');
const { LRUCache } = require('lru-cache');
const db = require('./database');

// Memory-bounded Rate Limit Store via LRU Cache
// Prevents OOM by naturally evicting oldest tracked IPs when hitting the cap.
class LRUStore {
    constructor(options) {
        this.cache = new LRUCache({ max: options.maxKeys, ttl: options.windowMs });
    }

    async increment(key) {
        const hits = (this.cache.get(key) || 0) + 1;
        this.cache.set(key, hits);
        return { totalHits: hits, resetTime: new Date(Date.now() + this.cache.ttl) };
    }

    async decrement(key) {
        const hits = this.cache.get(key) || 0;
        if (hits > 0) this.cache.set(key, hits - 1);
    }

    async resetKey(key) {
        this.cache.delete(key);
    }
}

const ANNOUNCE_INTERVAL = 1800; // 30 minutes

// Helper to convert an IPv4 address to 4 bytes buffer
function ipToBuffer(ip) {
    const parts = ip.split('.');
    if (parts.length !== 4) return Buffer.alloc(4);
    return Buffer.from(parts.map(p => parseInt(p, 10)));
}

// Helper to construct compact peer list
function constructCompactPeers(peers) {
    const bufferList = [];
    for (const peer of peers) {
        // IP 4 bytes + Port 2 bytes
        const ipBuf = ipToBuffer(peer.ip);
        const portBuf = Buffer.alloc(2);
        portBuf.writeUInt16BE(peer.port, 0);
        bufferList.push(Buffer.concat([ipBuf, portBuf]));
    }
    return Buffer.concat(bufferList);
}

function sendBencodeResponse(res, data) {
    res.set('Content-Type', 'text/plain');
    res.send(bencode.encode(data));
}

function sendBencodeError(res, message) {
    sendBencodeResponse(res, { 'failure reason': message });
}

function sendFakeSuccess(res, torrentId, peerId, compact, event) {
    if (event === 'stopped') {
        return sendBencodeResponse(res, { interval: ANNOUNCE_INTERVAL, peers: (compact == 1) ? Buffer.alloc(0) : [] });
    }
    try {
        const peers = db.prepare('SELECT ip, port, peer_id FROM peers WHERE torrent_id = ? AND peer_id != ? LIMIT 50').all(torrentId, peerId);
        let peerList = (compact == 1) ? constructCompactPeers(peers) : peers.map(p => ({ 'peer id': p.peer_id, ip: p.ip, port: p.port }));
        sendBencodeResponse(res, { interval: ANNOUNCE_INTERVAL, complete: 0, incomplete: 0, peers: peerList });
    } catch (e) {
        sendBencodeError(res, 'Database error');
    }
}

// Announce & Scrape Rate Limiter
const trackerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    store: new LRUStore({ maxKeys: 10000, windowMs: 15 * 60 * 1000 }), // Cap tracked IPs to 10k to prevent OOM
    handler: (req, res, next) => {
        sendBencodeError(res, 'Rate limit exceeded.');
    }
});

router.use(trackerLimiter);

// GET /:passkey/announce
router.get('/:passkey/announce', (req, res) => {
    const passkey = req.params.passkey;
    const { info_hash, peer_id, port, uploaded, downloaded, left, event, compact, no_peer_id } = req.query;

    if (!info_hash || !peer_id || !port) {
        return sendBencodeError(res, 'Missing required parameters');
    }

    // Usually info_hash is a 20-byte binary string from the client. Let's convert to hex for db lookups.
    // However, Express query parser might mangle binary data.
    // For simplicity, let's assume it comes as a hex string or we use what we get.
    // In a real tracker, you parse the raw URL: req.originalUrl
    // A robust way:
    let parsedInfoHash = info_hash;
    if (typeof info_hash === 'string' && info_hash.length === 20) {
        parsedInfoHash = Buffer.from(info_hash, 'binary').toString('hex');
    }

    try {
        const announceTransaction = db.transaction(() => {
            // 1. Authenticate user by passkey
            const user = db.prepare('SELECT id, is_banned, is_shadow_banned, seedbonus FROM users WHERE passkey = ?').get(passkey);
            if (!user) throw new Error('Invalid passkey');
            if (user.is_banned) throw new Error('Account banned');

            // 2. Find Torrent
            const torrent = db.prepare('SELECT id FROM torrents WHERE info_hash = ?').get(parsedInfoHash);
            if (!torrent) throw new Error('Torrent not registered on this tracker');

            const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
            const parsedPort = parseInt(port, 10);
            const parsedUp = parseInt(uploaded || 0, 10);
            const parsedDown = parseInt(downloaded || 0, 10);
            const parsedLeft = parseInt(left || 0, 10);

            // Fetch previous peer state to calculate deltas
            const oldPeer = db.prepare('SELECT uploaded, downloaded, last_action_at FROM peers WHERE torrent_id = ? AND peer_id = ?').get(torrent.id, peer_id);

            let upDelta = parsedUp;
            let downDelta = parsedDown;
            let timeDelta = ANNOUNCE_INTERVAL;

            if (oldPeer) {
                upDelta = parsedUp > oldPeer.uploaded ? parsedUp - oldPeer.uploaded : 0;
                downDelta = parsedDown > oldPeer.downloaded ? parsedDown - oldPeer.downloaded : 0;
                timeDelta = (new Date() - new Date(oldPeer.last_action_at)) / 1000;
            }

            // Advanced Anti-cheat Heuristics (Behavioral Fingerprinting)
            const MAX_SPEED_BPS = 125000000; // ~1 Gigabit per second
            let shouldShadowBan = false;

            if (timeDelta > 0) {
                const upSpeed = upDelta / timeDelta;
                const downSpeed = downDelta / timeDelta;

                if (upSpeed > MAX_SPEED_BPS || downSpeed > MAX_SPEED_BPS) {
                    shouldShadowBan = true;
                    db.prepare('INSERT INTO audit_logs (action, target_id, details) VALUES (?, ?, ?)').run('ANTI_CHEAT_SHADOWBAN', user.id, `Impossible speed detected. Up: ${upSpeed} bps, Down: ${downSpeed} bps`);
                }

                if (event === 'completed' && downSpeed > MAX_SPEED_BPS) {
                    shouldShadowBan = true;
                }
            }

            // Client spoofing/banned clients
            const BANNED_CLIENT_PREFIXES = ['-BT', '++'];
            for (const prefix of BANNED_CLIENT_PREFIXES) {
                if (peer_id.startsWith(prefix)) {
                    shouldShadowBan = true;
                    db.prepare('INSERT INTO audit_logs (action, target_id, details) VALUES (?, ?, ?)').run('ANTI_CHEAT_SHADOWBAN', user.id, `Banned BitTorrent client spoof: ${peer_id}`);
                }
            }

            if (shouldShadowBan && !user.is_shadow_banned) {
                db.prepare('UPDATE users SET is_shadow_banned = 1 WHERE id = ?').run(user.id);
                user.is_shadow_banned = 1;
            }

            if (user.is_shadow_banned) {
                return { torrentId: torrent.id, peerId: peer_id, bypass: true };
            }

            // 3. Update/Insert Peer
            if (event === 'stopped') {
                db.prepare('DELETE FROM peers WHERE torrent_id = ? AND peer_id = ?').run(torrent.id, peer_id);
            } else {
                db.prepare(`
                    INSERT INTO peers (torrent_id, user_id, peer_id, ip, port, uploaded, downloaded, left, last_action_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                    ON CONFLICT(torrent_id, peer_id) DO UPDATE SET
                    ip = excluded.ip,
                    port = excluded.port,
                    uploaded = excluded.uploaded,
                    downloaded = excluded.downloaded,
                    left = excluded.left,
                    last_action_at = CURRENT_TIMESTAMP
                `).run(torrent.id, user.id, peer_id, ip, parsedPort, parsedUp, parsedDown, parsedLeft);
            }

            // Update User overall stats with deltas
            if (upDelta > 0 || downDelta > 0) {
                 db.prepare('UPDATE users SET uploaded = uploaded + ?, downloaded = downloaded + ?, seedbonus = seedbonus + 1 WHERE id = ?').run(upDelta, downDelta, user.id);
            } else if (event !== 'stopped') {
                 db.prepare('UPDATE users SET seedbonus = seedbonus + 1 WHERE id = ?').run(user.id);
            }

            // Update torrent stats (seeders/leechers)
            db.prepare(`
                UPDATE torrents
                SET seeders = (SELECT COUNT(*) FROM peers WHERE torrent_id = ? AND left = 0),
                    leechers = (SELECT COUNT(*) FROM peers WHERE torrent_id = ? AND left > 0)
                WHERE id = ?
            `).run(torrent.id, torrent.id, torrent.id);

            return { torrentId: torrent.id, peerId: peer_id, bypass: false };
        });

        const txRes = announceTransaction();
        sendFakeSuccess(res, txRes.torrentId, txRes.peerId, compact, event);

    } catch (err) {
        if (err.message === 'Invalid passkey' || err.message === 'Account banned' || err.message === 'Torrent not registered on this tracker') {
            return sendBencodeError(res, err.message);
        }
        console.error(err);
        sendBencodeError(res, 'Internal server error');
    }
});

// GET /:passkey/scrape
router.get('/:passkey/scrape', (req, res) => {
    // Simplified scrape response
    const passkey = req.params.passkey;
    try {
        const user = db.prepare('SELECT id FROM users WHERE passkey = ?').get(passkey);
        if (!user) return sendBencodeError(res, 'Invalid passkey');

        const torrents = db.prepare('SELECT info_hash, seeders, leechers, completed FROM torrents').all();

        const files = {};
        for (const t of torrents) {
            // Info hash should be binary string for bencode
            const binHash = Buffer.from(t.info_hash, 'hex').toString('binary');
            files[binHash] = {
                complete: t.seeders,
                incomplete: t.leechers,
                downloaded: t.completed
            };
        }
        sendBencodeResponse(res, { files });
    } catch (err) {
        sendBencodeError(res, 'Database error');
    }
});

module.exports = router;
