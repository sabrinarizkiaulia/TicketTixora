
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// ==========================================
// MIDDLEWARE
// ==========================================

// ==========================================
// CORS
// HARUS DI ATAS STATIC UPLOADS DAN API ROUTES
// ==========================================
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
}));

// ==========================================
// BODY PARSER
// ==========================================
app.use(express.json({
  limit: '10mb'
}));

app.use(express.urlencoded({
  extended: true
}));

// ==========================================
// STATIC UPLOADS
// Membuka akses folder uploads ke publik
// ==========================================
app.use(
  '/uploads',
  express.static(path.join(__dirname, '../uploads'))
);

// ==========================================
// LOG REQUEST UNTUK DEBUGGING
// ==========================================
app.use((req, res, next) => {
  console.log('====================================');
  console.log(`${req.method} ${req.originalUrl}`);
  console.log('Content-Type:', req.headers['content-type']);
  // console.log('Request Body:', req.body);
  console.log('====================================');

  next();
});

// ==========================================
// TEST API
// ==========================================
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Tixora API berhasil berjalan'
  });
});

// ==========================================
// TEST DATABASE
// ==========================================
app.get('/api/test-db', async (req, res) => {
  try {
    const pool = require('./config/database');

    await pool.query('SELECT 1');

    return res.status(200).json({
      success: true,
      message: 'Database MySQL berhasil terhubung'
    });
  } catch (error) {
    console.error('Test database error:', error);

    return res.status(500).json({
      success: false,
      message: 'Database gagal terhubung',
      error: error.message
    });
  }
});

// ==========================================
// API ROUTES
// ==========================================
app.use('/api', require('./routes'));

// ==========================================
// ROUTE TIDAK DITEMUKAN
// ==========================================
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: `Endpoint ${req.originalUrl} tidak ditemukan`
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================
app.use((error, req, res, next) => {
  console.error('Global error:', error);

  return res.status(error.status || 500).json({
    success: false,
    message: error.message || 'Terjadi kesalahan pada server'
  });
});

module.exports = app;
