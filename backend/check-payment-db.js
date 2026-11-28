require("dotenv").config();

const pool = require("./config/db");

async function check() {
  try {
    const [tables] = await pool.query("SHOW TABLES");

    for (const row of tables) {
      const table = Object.values(row)[0];

      console.log("\n========== " + table + " ==========");

      const [columns] = await pool.query(
        "SHOW COLUMNS FROM `" + table + "`"
      );

      console.table(columns);
    }
  } catch (error) {
    console.error("Gagal membaca database:", error.message);
  } finally {
    await pool.end();
  }
}

check();