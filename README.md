# Autonomous Decentralized BitTorrent Tracker

## Overview

This is a highly secure, private, and fully autonomous decentralized BitTorrent tracker built using the Django framework. The primary focus of this architecture is impenetrable security, zero-day resistance, and strict user anonymity, coupled with advanced anti-cheat mechanisms.

## Core Functionalities

### Core Architecture & Development
- **Framework:** Built on Django for a robust, scalable backend architecture.
- **Decentralization:** The decentralized infrastructure ensures the tracker remains fully autonomous and resilient against single points of failure.
- **API & Connectivity:** A fully configurable API for external integrations, automated management, and secure sFTP access for backend file management and administrative operations.

### User & Community Features
- **Profiles:** Individual user profiles with real-time ratio and statistics tracking.
- **Economy:** A comprehensive seedbonus/economy system.
- **Community:** A global chatbox and structured forums.
- **Registration:** A secure, invite-only registration system.

### Impenetrable Security & Account Management
- **Passkey Revocation:** Self-service passkey revocation and reset mechanisms in the event of a leak.
- **2FA:** Mandatory Two-Factor Authentication (2FA).
- **Vulnerability Protection:** Absolute protection against common and advanced web vulnerabilities (SQLi, XSS, CSRF, etc.) utilizing Django's built in mechanisms.
- **Anonymity:** A strict minimal-to-zero IP-logging policy.

### Advanced Administration Panel
- **RBAC:** A powerful backend control panel with granular Role-Based Access Control.
- **Moderation:** Intuitive tools to manage users, oversee torrent moderation, and review detailed, immutable system audit logs.

### Tracker Engine
- **Performance:** High-performance, resource-efficient tracking engine with database indexes to optimize `announce` and `scrape` operations.
- **Anti-Cheat:** Automated algorithms designed to immediately detect, flag, and block ratio manipulation, spoofing, or unapproved BitTorrent clients.

## Setup Instructions

1. **Install Dependencies:** `pip install -r requirements.txt`
2. **Environment Variables:**
   - `SECRET_KEY`: Django secret key.
   - `ALLOWED_HOSTS`: Comma-separated list of allowed hosts (e.g., `localhost,127.0.0.1`).
3. **Database Setup:** Run `python manage.py makemigrations` and `python manage.py migrate` to apply all database changes, including the encrypted `ip` field for the `Peer` model.
4. **Run Server:** `python manage.py runserver`

## Recent Enhancements
- **Security:** Integrated `django-cryptography` to encrypt `Peer.ip` fields, strictly adhering to the minimal-to-zero IP-logging policy. Raw IPs are no longer stored in plaintext.
- **Performance:** Added database indexes for `User.passkey`, `Peer.last_action`, and `Peer.is_seeder` to speed up core tracker functions.
- **Web Interface:** Added a new dashboard view accessible at `/tracker/dashboard/` for authenticated users to view statistics, ratio, and recent torrents. The UI utilizes PicoCSS for a clean, minimalistic aesthetic.
