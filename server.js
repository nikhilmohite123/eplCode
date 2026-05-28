// server.js — InnoVault Backend Entry Point
const express = require('express');
const path = require('path');
const cors = require('cors');

const innovationRoutes = require('./routes/innovations');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Serve Static Files ──
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ──
app.use('/api/innovations', innovationRoutes);

// ── Serve index.html for root ──
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── 404 Handler ──
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Global Error Handler ──
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// ── Start Server ──
app.listen(PORT, () => {
  console.log(`✅ InnoVault server running at http://localhost:${PORT}`);
});

module.exports = app;
