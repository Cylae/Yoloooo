# Autonomous Decentralized BitTorrent Tracker

## Overview

This is a highly secure, private, and fully autonomous decentralized BitTorrent tracker built using Node.js, Express, and better-sqlite3. The primary focus of this architecture is impenetrable security, zero-day resistance, and strict user anonymity, coupled with advanced anti-cheat mechanisms.

## Core Functionalities

### Core Architecture & Development
- **Framework:** Built on Node.js and Express for a robust, scalable, and highly concurrent backend architecture.
- **Database:** Uses `better-sqlite3` with Write-Ahead Logging (WAL) and synchronous execution for massive concurrency.
- **Decentralization:** The decentralized infrastructure ensures the tracker remains fully autonomous and resilient against single points of failure.
- **API & Connectivity:** A fully configurable API for external integrations, automated management, and secure sFTP access for backend file management and administrative operations.

### User & Community Features
- **Profiles:** Individual user profiles with real-time ratio and statistics tracking.
- **Economy:** A comprehensive seedbonus/economy system.
- **Community:** A global chatbox and structured forums.
- **Registration:** A secure, invite-only registration system.

### Impenetrable Security & Account Management
- **Passkey Revocation:** Self-service passkey revocation and reset mechanisms in the event of a leak.
- **2FA:** Mandatory Two-Factor Authentication (2FA) via `otplib`.
- **Vulnerability Protection:** Absolute protection against common and advanced web vulnerabilities (SQLi, XSS, CSRF, etc.) utilizing Helmet, Express-Rate-Limit, and LRU-Cache for DDoS mitigation.
- **Anonymity:** A strict minimal-to-zero IP-logging policy. Password hashing is strictly handled using `argon2id`.

### Advanced Administration Panel
- **RBAC:** A powerful backend control panel with granular Role-Based Access Control.
- **Moderation:** Intuitive tools to manage users, oversee torrent moderation, and review detailed, immutable system audit logs.

### Tracker Engine
- **Performance:** High-performance, resource-efficient tracking engine with database indexes to optimize `announce` and `scrape` operations.
- **Anti-Cheat:** Automated algorithms designed to immediately detect, flag, and block ratio manipulation, spoofing, or unapproved BitTorrent clients.

## Setup Instructions

1. **Install Dependencies:** `npm install`
2. **Environment Variables:**
   - `JWT_SECRET`: Secret key for JSON Web Tokens.
   - `PORT`: Port the server runs on (default: 3000).
3. **Database Setup:** The SQLite database (`tracker.db`) will automatically initialize and seed the genesis user on the first run using `better-sqlite3`.
4. **Run Server:** `node server.js`

## Recent Enhancements
- **Security:** Integrated Argon2id for secure password hashing and strict memory-bounded rate limiting via LRU cache to prevent OOM vulnerabilities during DDoS attacks.
- **Performance:** Added database PRAGMA optimizations (WAL, foreign keys, busy timeout) to speed up core tracker functions and handle high concurrency natively.
- **Web Interface:** Implemented a modern, responsive interface utilizing Tailwind CSS, Chart.js for data visualization, and Express static file serving.
