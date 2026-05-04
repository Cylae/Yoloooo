const request = require('supertest');
const app = require('../server');
const db = require('../database');

describe('Auth API', () => {
    let inviteCode = '';

    beforeAll(async () => {
        await db.seedDB();
        // clean any residual from prev test crashes
        db.prepare('DELETE FROM invites WHERE invite_code = ?').run('test-invite');
        // Create an invite code to use for registration test
        db.prepare('INSERT INTO invites (invite_code, inviter_id) VALUES (?, ?)').run('test-invite', 1);
        inviteCode = 'test-invite';
    });

    afterAll(() => {
        // cleanup test user
        db.prepare('PRAGMA foreign_keys = OFF').run();
        db.prepare('DELETE FROM users WHERE username = ?').run('testuser');
        db.prepare('DELETE FROM invites WHERE invite_code = ?').run('test-invite');
        db.prepare('PRAGMA foreign_keys = ON').run();
    });

    it('should register a new user with valid invite code', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                username: 'testuser',
                password: 'password123',
                invite_code: inviteCode
            });

        expect(response.status).toBe(201);
        expect(response.body.message).toBe('Registration successful.');
        expect(response.body.user).toHaveProperty('passkey');
    });

    it('should login an existing user with valid 2FA token', async () => {
        const { authenticator } = require('@otplib/preset-default');

        // Retrieve the generated secret for testuser
        const user = db.prepare('SELECT two_factor_secret FROM users WHERE username = ?').get('testuser');
        const token = authenticator.generate(user.two_factor_secret);

        const response = await request(app)
            .post('/api/auth/login')
            .send({
                username: 'testuser',
                password: 'password123',
                token: token
            });

        expect(response.status).toBe(200);
        expect(response.body.message).toBe('Login successful.');
        // Verify that HttpOnly cookie is set
        const setCookieHeader = response.headers['set-cookie'];
        expect(setCookieHeader).toBeDefined();
        expect(setCookieHeader[0]).toMatch(/jwt=.*HttpOnly/);
    });

    it('should fail login without 2FA token', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({
                username: 'testuser',
                password: 'password123'
            });

        expect(response.status).toBe(401);
        expect(response.body.error).toBe('2FA token required.');
    });

    it('should fail login with invalid password', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({
                username: 'testuser',
                password: 'wrongpassword',
                token: '123456'
            });

        expect(response.status).toBe(401);
        expect(response.body.error).toBe('Invalid username or password.');
    });
});
