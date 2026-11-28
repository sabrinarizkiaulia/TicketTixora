require("dotenv").config({ path: require("path").join(__dirname, ".env") });

const mysql = require("mysql2/promise");

async function auditDatabase() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME,
    });

    console.log("\n========== DATABASE TICKETTIXORA ==========");
    const [db] = await connection.query("SELECT DATABASE() AS database_name");
    console.log("Database:", db[0].database_name);

    const [tables] = await connection.query("SHOW TABLES");

    for (const row of tables) {
      const tableName = Object.values(row)[0];
      console.log(`\n========== TABEL: ${tableName} ==========`);

      const [columns] = await connection.query(
        `SHOW COLUMNS FROM \`${tableName}\``
      );

      console.table(columns.map((column) => ({
        Field: column.Field,
        Type: column.Type,
        Null: column.Null,
        Key: column.Key,
        Default: column.Default,
      })));
    }

    console.log("\nAUDIT DATABASE SELESAI.");
  } catch (error) {
    console.error("AUDIT DATABASE GAGAL:", error.message);
    process.exitCode = 1;
  } finally {
    if (connection) await connection.end();
  }
}

auditDatabase();
