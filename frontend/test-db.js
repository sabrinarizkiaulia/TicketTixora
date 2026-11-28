
require("dotenv").config({ path: ".env.local" });

const mysql = require("mysql2/promise");

async function testConnection() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "tixtix",
    });

    const [rows] = await connection.query("SELECT DATABASE() AS databaseName");
    console.log("Koneksi MySQL berhasil:", rows[0].databaseName);

    await connection.end();
  } catch (error) {
    console.error("Koneksi MySQL gagal:", error.message);
    process.exitCode = 1;
  }
}

testConnection();
