require('dotenv').config();
console.log('MIDTRANS CONFIG:', {
  isProduction: process.env.MIDTRANS_IS_PRODUCTION,
  serverKeyLoaded: Boolean(process.env.MIDTRANS_SERVER_KEY),
  serverKeyIsSandbox: process.env.MIDTRANS_SERVER_KEY?.startsWith('SB-Mid-server-'),
  clientKeyLoaded: Boolean(process.env.MIDTRANS_CLIENT_KEY),
  clientKeyIsSandbox: process.env.MIDTRANS_CLIENT_KEY?.startsWith('SB-Mid-client-')
});

const express = require('express'); // <-- TAMBAHKAN INI
const path = require('path');       // <-- TAMBAHKAN INI
const app = require('./src/app');
const pool = require('./src/config/database');

// Menyajikan folder uploads ke publik (agar gambar bisa diakses)
// Letakkan setelah app di-import, dan sebelum listen

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';
let server;

// ==========================================
// START SERVER
// ==========================================
async function startServer() {
  try {
    // Cek koneksi database
    await pool.query('SELECT 1');


    
    console.log('====================================');
    console.log('Database MySQL berhasil terhubung.');
    console.log('====================================');

    // Jalankan Express
    server = app.listen(PORT, HOST, () => {
      console.log('====================================');
      console.log('TIXORA API BERHASIL DIJALANKAN');
      console.log('====================================');
      console.log(`Server       : http://${HOST}:${PORT}`);
      console.log(`Test API     : http://${HOST}:${PORT}/`);
      console.log(`Test Database: http://${HOST}:${PORT}/api/test-db`);
      console.log('====================================');
    });

    server.on('error', (error) => {
      console.error('Server error:', error);
      if (error.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} sudah digunakan.`);
      }
      process.exit(1);
    });

  } catch (error) {
    console.error('====================================');
    console.error('GAGAL MENJALANKAN TIXORA API');
    console.error('====================================');
    console.error('Pesan:', error.message);
    console.error('Kode:', error.code);
    process.exit(1);
  }
}

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================
async function shutdown() {
  console.log('\nMenutup server Tixora...');
  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }
    await pool.end();
    console.log('Server berhasil dihentikan.');
    console.log('Koneksi database berhasil ditutup.');
    process.exit(0);
  } catch (error) {
    console.error('Gagal menutup server:', error.message);
    process.exit(1);
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Jalankan server
startServer();