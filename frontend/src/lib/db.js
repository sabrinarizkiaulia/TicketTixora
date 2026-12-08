// frontend/src/lib/db.js
import mysql from "mysql2/promise";

// Gunakan global agar koneksi tidak bocor saat development (hot reload)
const globalForDb = globalThis;

export const pool =
  globalForDb.pool ||
  mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "tixtix", // pastikan nama DB kamu benar
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: true, // <-- PENTING: agar format tanggal dari MySQL tidak error
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pool = pool;
}

// Fungsi bantuan untuk query
export async function query(sql, params) {
  const [rows] = await pool.query(sql, params);
  return rows;
}