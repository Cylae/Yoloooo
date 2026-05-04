const request = require('supertest');
const app = require('../server');
const db = require('../database');

describe('Tracker API', () => {
    let testPasskey = '';
    let testInfoHash = '12345678901234567890'; // 20 bytes hex for testing

    beforeAll(async () => {
        await db.seedDB();

        db.prepare('PRAGMA foreign_keys = OFF').run();
        db.prepare('DELETE FROM peers').run();
        db.prepare('DELETE FROM torrents WHERE info_hash = ?').run(testInfoHash);
        db.prepare('DELETE FROM users WHERE username = ?').run('trackeruser');
        db.prepare('PRAGMA foreign_keys = ON').run();

        // Create a test user directly in DB
        const result = db.prepare('INSERT INTO users (username, password_hash, passkey) VALUES (?, ?, ?)').run('trackeruser', 'hash', 'testpasskey123');
        const userId = result.lastInsertRowid;
        testPasskey = 'testpasskey123';

        // Add a test torrent (hex encoded for the db lookup)
        const hexInfoHash = Buffer.from(testInfoHash, 'binary').toString('hex');
        db.prepare('INSERT INTO torrents (info_hash, name, uploader_id) VALUES (?, ?, ?)').run(hexInfoHash, 'test.torrent', userId);
    });

    afterAll(() => {
        db.prepare('PRAGMA foreign_keys = OFF').run();
        db.prepare('DELETE FROM peers').run();
        db.prepare('DELETE FROM torrents WHERE info_hash = ?').run(testInfoHash);
        db.prepare('DELETE FROM users WHERE username = ?').run('trackeruser');
        db.prepare('PRAGMA foreign_keys = ON').run();
    });

    it('should announce successfully', async () => {
        const response = await request(app)
            .get(`/${testPasskey}/announce`)
            .query({
                info_hash: testInfoHash,
                peer_id: '12345678901234567890',
                port: 6881,
                uploaded: 0,
                downloaded: 0,
                left: 1000
            });

        expect(response.status).toBe(200);
        expect(response.type).toBe('text/plain'); // bencode response
        // Even if we fail to bencode 'interval', bencode uses specific markers, 'e', 'd', 'i'.
        // Let's just make sure it doesn't contain 'failure reason' for success.
        expect(response.text.includes('failure reason')).toBeFalsy();
    });

    it('should fail with invalid passkey', async () => {
        const response = await request(app)
            .get(`/invalidpasskey/announce`)
            .query({
                info_hash: testInfoHash,
                peer_id: '12345678901234567890',
                port: 6881
            });

        expect(response.status).toBe(200); // Standard tracker response, but bencoded error
        expect(response.text.includes('failure reason')).toBeTruthy();
    });
});
