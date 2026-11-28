
const pool = require("../config/database");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/token");

// ======================================================
// REGISTER
// ======================================================
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validasi input
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Nama, email, dan password wajib diisi",
      });
    }

    const trimmedName = String(name).trim();
    const normalizedEmail = String(email).toLowerCase().trim();

    if (!trimmedName) {
      return res.status(400).json({
        success: false,
        message: "Nama tidak boleh kosong",
      });
    }

    // Validasi email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Format email tidak valid",
      });
    }

    // Validasi password
    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password minimal 8 karakter",
      });
    }

    // Periksa email
    const [existingUsers] = await pool.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email sudah terdaftar",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(String(password), 10);

    // Registrasi customer menggunakan role USER
    // USER tetap diperlakukan sebagai CUSTOMER di frontend.
    const [result] = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, 'USER')`,
      [trimmedName, normalizedEmail, hashedPassword]
    );

    const user = {
      id: result.insertId,
      name: trimmedName,
      email: normalizedEmail,
      role: "USER",
    };

    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: "Registrasi berhasil",
      user,
      token,
      data: {
        user,
        token,
      },
    });
  } catch (error) {
    console.error("Register error:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal melakukan registrasi",
    });
  }
};

// ======================================================
// LOGIN
// ======================================================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email dan password wajib diisi",
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    // Cari akun berdasarkan email
    const [users] = await pool.query(
      `SELECT
        id,
        name,
        email,
        password,
        role,
        is_active
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [normalizedEmail]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Email atau password salah",
      });
    }

    const user = users[0];

    // Verifikasi password
    const validPassword = await bcrypt.compare(
      String(password),
      user.password
    );

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: "Email atau password salah",
      });
    }

    // Periksa status akun
    if (
      user.is_active !== null &&
      user.is_active !== undefined &&
      Number(user.is_active) === 0
    ) {
      return res.status(403).json({
        success: false,
        message: "Akun kamu sedang dinonaktifkan oleh administrator",
      });
    }

    // Normalisasi role
    const role = String(user.role || "USER").toUpperCase().trim();

    const allowedRoles = ["USER", "CUSTOMER", "EO", "ADMIN"];

    if (!allowedRoles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Role akun tidak dikenali",
      });
    }

    // Data user untuk token
    const userData = {
      id: user.id,
      name: user.name,
      email: user.email,
      role,
    };

    // Generate JWT
    const token = generateToken(userData);

    return res.status(200).json({
      success: true,
      message: "Login berhasil",
      user: userData,
      token,
      data: {
        user: userData,
        token,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal melakukan login",
    });
  }
};

// ======================================================
// GET CURRENT USER
// ======================================================
exports.getMe = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Sesi login tidak valid",
      });
    }

    const [users] = await pool.query(
      `SELECT
        id,
        name,
        email,
        role,
        is_active,
        created_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Pengguna tidak ditemukan",
      });
    }

    const user = users[0];

    if (
      user.is_active !== null &&
      user.is_active !== undefined &&
      Number(user.is_active) === 0
    ) {
      return res.status(403).json({
        success: false,
        message: "Akun kamu sudah dinonaktifkan",
      });
    }

    user.role = String(user.role || "USER").toUpperCase().trim();

    return res.status(200).json({
      success: true,
      message: "Data pengguna berhasil diambil",
      user,
      data: user,
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal mengambil data pengguna",
    });
  }
};

// ======================================================
// UPDATE PROFILE
// ======================================================
exports.updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Sesi login tidak valid",
      });
    }

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: "Nama dan email wajib diisi",
      });
    }

    const trimmedName = String(name).trim();
    const normalizedEmail = String(email).toLowerCase().trim();

    if (!trimmedName) {
      return res.status(400).json({
        success: false,
        message: "Nama tidak boleh kosong",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Format email tidak valid",
      });
    }

    // Periksa apakah email digunakan akun lain
    const [existingUsers] = await pool.query(
      `SELECT id
       FROM users
       WHERE email = ?
       AND id != ?
       LIMIT 1`,
      [normalizedEmail, req.user.id]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email sudah digunakan akun lain",
      });
    }

    await pool.query(
      `UPDATE users
       SET name = ?, email = ?
       WHERE id = ?`,
      [trimmedName, normalizedEmail, req.user.id]
    );

    const [users] = await pool.query(
      `SELECT id, name, email, role, created_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Pengguna tidak ditemukan",
      });
    }

    const user = users[0];

    user.role = String(user.role || "USER").toUpperCase().trim();

    return res.status(200).json({
      success: true,
      message: "Profil berhasil diperbarui",
      user,
      data: user,
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal memperbarui profil",
    });
  }
};

// ======================================================
// CHANGE PASSWORD
// ======================================================
exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Sesi login tidak valid",
      });
    }

    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Password lama dan baru wajib diisi",
      });
    }

    if (String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password baru minimal 8 karakter",
      });
    }

    // Ambil password lama
    const [users] = await pool.query(
      `SELECT password
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Pengguna tidak ditemukan",
      });
    }

    // Verifikasi password lama
    const validPassword = await bcrypt.compare(
      String(oldPassword),
      users[0].password
    );

    if (!validPassword) {
      return res.status(400).json({
        success: false,
        message: "Password lama tidak sesuai",
      });
    }

    // Hash password baru
    const hashedPassword = await bcrypt.hash(
      String(newPassword),
      10
    );

    await pool.query(
      `UPDATE users
       SET password = ?
       WHERE id = ?`,
      [hashedPassword, req.user.id]
    );

    return res.status(200).json({
      success: true,
      message: "Password berhasil diubah",
    });
  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      success: false,
      message: "Gagal mengubah password",
    });
  }
};
