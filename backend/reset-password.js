
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");
require("dotenv").config();

async function resetPassword() {
  const email = "user@example.com";
  const newPassword = "UserTest123!";

  const db = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "tixtix",
  });

  try {
    const [users] = await db.execute(
      "SELECT id, email FROM users WHERE email = ?",
      [email]
    );

    if (users.length === 0) {
      console.log("Akun tidak ditemukan:", email);
      return;
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await db.execute(
      "UPDATE users SET password = ? WHERE email = ?",
      [hashedPassword, email]
    );

    console.log("Password berhasil diubah!");
    console.log("Email:", email);
    console.log("Password baru:", newPassword);
  } finally {
    await db.end();
  }
}

resetPassword().catch((error) => {
  console.error("Gagal mengubah password:", error.message);
  process.exitCode = 1;
});
