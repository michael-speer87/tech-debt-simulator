require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// --- 1. POSTGRES CONNECTION POOL CONFIGURATION ---
const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: 'localhost',
    database: 'postgres',
    password: process.env.DB_PASSWORD || 'Zoeelynnray8717',
    port: 5432,
});

// Test the database connection on startup
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('Database connection matrix failure:', err);
    } else {
        console.log('PostgreSQL Network Node Linked successfully.');
    }
});

// Middleware
app.use(cors())
app.use(express.json());

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ status: "error", message: "Invalid or expired token"});
    }

    jwt.verify(token, JWT_SECRET, (err, verifiedUser) => {
        if (err) {
            return res.status(403).json({ status: "error", message: "Invalid or expired token"});
        }
        req.user = verifiedUser;
        next();
    });
};

// Authentication Endpoints

// 1. User Account Registration
app.post('/api/auth/register', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ status: "error", message: "Username and password are required." });
    }

    try {
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        const userResult = await pool.query(
            'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id', 
            [username, passwordHash]
        );

        const newUserId = userResult.rows[0].id;

        const defaultState = {
            linesOfCode: 0,
            techDebt: 0.0,
            assets: { scripts: 0, devs: 0, seniorDevs: 0, leadDevs: 0, autoRefactors: 0 }
        };

        await pool.query(
            'INSERT INTO player_saves (user_id, game_state) VALUES ($1, $2)',
            [newUserId, JSON.stringify(defaultState)]
        );

        return res.status(201).json({ status: "success", message: "User registered and profile initiated." });
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({ status: "error", message: "Username already exists." });
        }
        console.error('Error during registration:', err);
        return res.status(500).json({ status: "error", message: "Internal server error." });
    }
});

// 2. User Account Authentication (Login)
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;

    try {
        const userResult = await pool.query('SELECT id, password_hash FROM users WHERE username = $1', [username]);

        if (userResult.rows.length === 0) {
            return res.status(400).json({ status: "error", message: "Invalid credentials." });
        }

        const user = userResult.rows[0];
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);

        if (!isPasswordValid) {
            return res.status(400).json({ status: "error", message: "Invalid credentials." });
        }

        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '24h' });
        
        return res.json({ status: "success", token, username }); 
    } catch (err) {
        console.error("Login error:", err);
        return res.status(500).json({ status: "error", message: "Server authenthication failure." });
    }
});

// Save profile state 
app.post('/api/save', authenticateToken, async (req, res) => {
    const { gameState } = req.body;
    const verifiedUserId = req.user.userId;

    if (!gameState) {
        return res.status(400).json({ status: "error", message: "No game state payload provided." });
    }

    try {
        // Guard against decimals hitting our main currency tracking
        if (gameState.linesOfCode) {
            gameState.linesOfCode = Math.floor(gameState.linesOfCode);
        }

        const queryText = `
            UPDATE player_saves
            SET game_state = $1, updated_at = NOW()
            WHERE user_id = $2
        `;
        await pool.query(queryText, [JSON.stringify(gameState), verifiedUserId]);
        return res.json({ status: "success", message: "Progress compiled safely under JSONB layout." });
    } catch (err) {
        console.error("DB Save error:", err);
        return res.status(500).json({ status: "error", message: "Database write failure." });
    }
});

// Load profile state
app.get('/api/load', authenticateToken, async (req, res) => {
    const verifiedUserId = req.user.userId;
    try {
        const result = await pool.query(
            'SELECT game_state FROM player_saves WHERE user_id = $1',
            [verifiedUserId]
        );

        if (result.rows.length === 0) {
            console.log("No rows.")
            return res.status(404).json({ status: "error", message: "No save profile generated for this account." });   
        }

        // Just pass back the raw database JSON object directly to the front-end store
        return res.json(result.rows[0].game_state);
    } catch (err) {
        console.error("DB Load error:", err);
        return res.status(500).json({ status: "error", message: "Database read failure." });
    }
});

app.listen(PORT, () => {
    console.log(`Tech Debt Full-Stack Engine active at http://localhost:${PORT}`);
});