require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');

const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

const helmet = require('helmet');

// Middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "https://cdn.jsdelivr.net", "https://cdn.tailwindcss.com"], // Strict: No unsafe-inline
            styleSrc: ["'self'", "https://cdn.jsdelivr.net", "https://cdn.tailwindcss.com"], // Removed unsafe-inline
            imgSrc: ["'self'", "data:"],
            connectSrc: ["'self'"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"],
        },
    },
    frameguard: {
        action: "deny",
    },
    noSniff: true,
}));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve static files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Simple logging middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Import and use routes (to be created)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/forums', require('./routes/forums'));
app.use('/api/admin', require('./routes/admin'));
app.use('/', require('./tracker')); // /announce and /scrape

// Root endpoint for testing
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Tracker Backend is running.' });
});

// Start Server
if (require.main === module) {
    // wait for db seeding before starting
    db.seedDB().then(() => {
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    });
}

module.exports = app;
