
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME,

  waitForConnections: true,
  connectionLimit: 10,

  // Batasi antrean agar request tidak menunggu tanpa batas.
  queueLimit: 50,

  // Batas waktu ketika membuat koneksi baru.
  connectTimeout: 10000,

  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

// Log ketika koneksi database digunakan.
pool.on('acquire', (connection) => {
  console.log(`[DATABASE] Connection ${connection.threadId} acquired`);
});

pool.on('release', (connection) => {
  console.log(`[DATABASE] Connection ${connection.threadId} released`);
});

pool.on('enqueue', () => {
  console.warn('[DATABASE] Menunggu koneksi yang tersedia...');
});

pool.on('connection', (connection) => {
  console.log(`[DATABASE] Connection ${connection.threadId} created`);
});

module.exports = pool;
