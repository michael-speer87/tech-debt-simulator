const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = 3001;

// --- 1. POSTGRES CONNECTION POOL CONFIGURATION ---
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'postgres',
    password: 'Zoeelynnray8717',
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

// --- ENDPOINT 1: SAVE TO POSTGRESQL ---
app.post('/api/save', async (req, res) => {
    const queryText = `
        UPDATE player_saves
        SET lines_of_code = $1, scripts = $2, devs = $3, tech_debt = $4, updated_at = NOW()
        WHERE id = 1;
    `;
    const values = [linesOfCode, scripts, devs, techDebt];

    try {
        await pool.query(queryText, values);
        console.log("Game state safely compiled to SQL relational disk!");
        return res.json({ status: "success", message: "Game saved to cloud database."});
    } catch (err) {
        console.error("Database save error:", err);
        return res.status(500).json({ status: "error", message: "Database write failure" });
    }
});

// --- ENDPOINT 2: LOAD FROM POSTGRESQL ---
app.get('/api/load', async (req, res) => {
    try {
        const result = await pool.query('SELECT lines_of_code, scripts, devs, tech_debt FROM player_saves WHERE id = 1');

        if (result.rows.length === 0) {
            return res.status(404).json({ status: "error", message: "No save records exist." });
        }

        const dbRow = result.rows[0];
        const gameState = {
            linesOfCode: parseInt(dbRow.lines_of_code, 10),
            scripts: dbRow.scripts,
            devs: dbRow.devs,
            techDebt: parseFloat(dbRow.tech_debt)
        };

        return res.json(gameState);
    } catch (err) {
        console.error("Database load error:", err);
        return res.status(500).json({ status: "error", message: "Database read failure" });
    }
});

app.listen(PORT, () => {
    console.log(`Tech Debt Full-Stack Engine active at http://localhost:${PORT}`);
});