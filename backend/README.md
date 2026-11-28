# DOKUMENTASI BACKEND TICKETTIXORA

TicketTixora adalah platform pemesanan dan manajemen tiket konser online terintegrasi berbasis **Node.js**, **Express.js**, **MySQL**, **JWT**, dan **Midtrans Sandbox**.

---

## 1. STRUKTUR FOLDER BACKEND

```
backend/
├── server.js                        # Entry point server HTTP & MySQL pool test
├── package.json                     # Dependencies & scripts
├── .env                             # Konfigurasi environment aktif
├── .env.example                     # Contoh template konfigurasi environment
├── README.md                        # Dokumentasi teknis sistem
├── database/
│   ├── audit_tixtix.sql             # Skrip SQL untuk audit kondisi aktual tabel MySQL
│   └── migrations/
│       └── 01_tixtix_patch.sql      # Skrip SQL patch & migration aman (idempotent)
├── uploads/                         # Direktori penyimpanan poster konser & dokumen EO
└── src/
    ├── app.js                       # Konfigurasi Express, CORS, rate limiter, static uploads
    ├── config/
    │   ├── database.js              # MySQL connection pool (mysql2/promise)
    │   └── midtrans.js              # Konfigurasi Midtrans client
    ├── controllers/
    │   ├── auth.controller.js       # Register, Login (NextAuth compatible), profil & password
    │   ├── user.controller.js       # Dashboard user, orders, tickets, favorites, profile
    │   ├── concert.controller.js    # Katalog konser publik & manajemen konser EO/Admin
    │   ├── category.controller.js   # Kategori tiket (Regular, VIP, VVIP), kuota & harga
    │   ├── order.controller.js      # Pemesanan tiket, validasi stok, auto Snap Midtrans
    │   ├── payment.controller.js    # Notifikasi Midtrans webhook, verifikasi signature, e-ticket
    │   ├── ticket.controller.js     # Scan QR Code, check-in tiket di venue konser
    │   ├── eo.controller.js         # Pengajuan EO, dashboard EO, peserta konser, scan log
    │   ├── admin.controller.js      # Dashboard admin, kelola user, review EO, orders, audit log
    │   └── seat.controller.js       # Denah dan reservasi kursi bernomor (concert_seats)
    ├── middlewares/
    │   ├── auth.middleware.js       # Authenticate JWT token & Authorize role (USER, EO, ADMIN)
    │   ├── upload.middleware.js     # Multer file upload filter & size limit
    │   └── error.middleware.js      # 404 handler & global error handler
    ├── routes/
    │   ├── index.js                 # Router aggregator
    │   ├── auth.routes.js           # Endpoint /api/auth
    │   ├── user.routes.js           # Endpoint /api/user
    │   ├── concert.routes.js        # Endpoint /api/concerts
    │   ├── category.routes.js       # Endpoint /api/ticket-categories
    │   ├── order.routes.js          # Endpoint /api/orders
    │   ├── payment.routes.js        # Endpoint /api/payments
    │   ├── ticket.routes.js         # Endpoint /api/tickets
    │   ├── favorite.routes.js       # Endpoint /api/favorites
    │   ├── eo.routes.js             # Endpoint /api/eo
    │   ├── admin.routes.js          # Endpoint /api/admin
    │   └── seat.routes.js           # Endpoint /api/seats
    ├── services/
    │   ├── midtrans.service.js      # Snap API, Core API status, SHA512 signature verify
    │   ├── qr.service.js            # QR Token crypto, ticket code & QR Code generation
    │   └── audit.service.js         # Pencatatan audit log aktivitas admin ke database
    └── utils/
        └── token.js                 # JWT sign & expiration utility
```

---

## 2. DAFTAR ENDPOINT API

### A. Autentikasi (`/api/auth`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `POST` | `/api/auth/register` | Publik | Registrasi akun baru (default role: `USER`) |
| `POST` | `/api/auth/login` | Publik | Login pengguna, menghasilkan JWT token & data user (kompatibel NextAuth) |
| `GET` | `/api/auth/me` | Login | Mendapatkan profil akun yang sedang login |
| `PUT` | `/api/auth/profile` | Login | Memperbarui nama dan email akun |
| `PATCH` | `/api/auth/change-password` | Login | Mengubah kata sandi akun |

### B. Pengguna / Pembeli (`/api/user` & `/api/favorites`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/user/dashboard` | Login (USER) | Statistik pesanan, e-ticket aktif, konser mendatang, dan favorit |
| `GET` | `/api/user/orders` | Login (USER) | Riwayat seluruh pesanan tiket milik akun |
| `GET` | `/api/user/tickets` | Login (USER) | Daftar e-ticket milik akun lengkap dengan QR token |
| `GET` | `/api/user/favorites` | Login (USER) | Daftar konser yang ditambahkan ke favorit |
| `POST` | `/api/user/favorites/:concertId` | Login (USER) | Menambahkan konser ke daftar favorit |
| `DELETE` | `/api/user/favorites/:concertId` | Login (USER) | Menghapus konser dari daftar favorit |
| `GET` | `/api/user/profile` | Login (USER) | Melihat profil user |
| `PATCH` | `/api/user/profile` | Login (USER) | Memperbarui nama & email user |

### C. Konser & Acara (`/api/concerts`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/concerts` | Publik | Melihat daftar konser berstatus `PUBLISHED` (filter: search, genre, location) |
| `GET` | `/api/concerts/:id` | Publik | Detail lengkap konser beserta kategori tiket |
| `GET` | `/api/concerts/eo/my-concerts` | EO, ADMIN | Daftar konser milik EO yang sedang login |
| `POST` | `/api/concerts` | EO, ADMIN | Membuat konser baru (status awal: `DRAFT`) + upload poster |
| `PUT` | `/api/concerts/:id` | EO, ADMIN | Memperbarui data konser milik EO |
| `PATCH` | `/api/concerts/:id/status` | EO, ADMIN | Memperbarui status konser (`DRAFT`, `PUBLISHED`, `CANCELLED`) |
| `DELETE` | `/api/concerts/:id` | EO, ADMIN | Membatalkan konser (`CANCELLED`) |

### D. Kategori Tiket (`/api/ticket-categories`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/ticket-categories/concert/:concertId` | Publik | Daftar kategori tiket untuk konser tertentu beserta sisa kuota |
| `GET` | `/api/ticket-categories/:id` | Publik | Detail kategori tiket |
| `POST` | `/api/ticket-categories` | EO, ADMIN | Membuat kategori tiket (Regular, VIP, VVIP) beserta harga & kuota |
| `PUT` | `/api/ticket-categories/:id` | EO, ADMIN | Mengubah nama, harga, atau kuota kategori tiket |
| `DELETE` | `/api/ticket-categories/:id` | EO, ADMIN | Menghapus kategori tiket (hanya jika belum ada transaksi) |

### E. Pemesanan Tiket (`/api/orders`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `POST` | `/api/orders` | Login | Membuat pesanan baru, mengunci kuota tiket, dan langsung membuat Snap Midtrans |
| `GET` | `/api/orders/my-orders` | Login | Melihat daftar pesanan akun yang sedang login |
| `GET` | `/api/orders/:id` | Login | Melihat detail pesanan, rincian tiket, dan status pembayaran |
| `PATCH` | `/api/orders/:id/cancel` | Login | Membatalkan pesanan yang masih berstatus `PENDING` |

### F. Pembayaran Midtrans (`/api/payments`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `POST` | `/api/payments/create` | Login | Membuat transaksi Snap Midtrans untuk pesanan tertentu |
| `GET` | `/api/payments/status/:orderId` | Login | Memeriksa status pembayaran pesanan |
| `POST` | `/api/payments/notification` | Publik (Webhook) | Webhook Midtrans: verifikasi signature, ubah order jadi `PAID`, terbitkan `e_tickets` |
| `GET` | `/api/payments/my-tickets` | Login | Melihat e-ticket yang telah terbit setelah pembayaran |

### G. E-Ticket & Validasi QR Code (`/api/tickets`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/tickets/my-tickets` | Login | Melihat e-ticket milik akun yang login |
| `GET` | `/api/tickets/:id` | Login | Melihat detail e-ticket |
| `GET` | `/api/tickets/qr/:qrToken` | Publik | Preview validasi QR token tiket |
| `POST` | `/api/tickets/scan` | EO, ADMIN | Validasi QR Code dan check-in tiket di pintu masuk konser |

### H. Event Organizer (`/api/eo`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `POST` | `/api/eo/applications` | USER | Mengajukan diri menjadi Event Organizer + upload dokumen pendukung |
| `GET` | `/api/eo/applications/me` | USER, EO | Melihat status pengajuan EO milik akun |
| `GET` | `/api/eo/experiences/me` | USER, EO | Melihat data pengalaman yang diajukan |
| `PUT` | `/api/eo/applications/:id` | USER, EO | Memperbarui pengajuan jika diminta revisi oleh Admin |
| `GET` | `/api/eo/dashboard` | EO, ADMIN | Dashboard statistik EO (total konser, tiket terjual, pendapatan, order) |
| `GET` | `/api/eo/profile` | EO, ADMIN | Melihat profil organisasi EO yang terverifikasi |
| `GET` | `/api/eo/orders` | EO, ADMIN | Melihat seluruh pesanan untuk konser-konser milik EO ini |
| `GET` | `/api/eo/attendees` | EO, ADMIN | Daftar peserta konser untuk keperluan check-in / absensi |
| `GET` | `/api/eo/scan-logs` | EO, ADMIN | Riwayat scan check-in tiket konser milik EO |
| `POST` | `/api/eo/scan` | EO, ADMIN | Validasi QR Code tiket konser milik EO |

### I. Administrator (`/api/admin`)
| Method | Endpoint | Hak Akses | Deskripsi |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | ADMIN | Dashboard statistik platform, perbandingan status event, pesanan |
| `GET` | `/api/admin/users` & `/api/users` | ADMIN | Melihat daftar seluruh pengguna terdaftar (filter search, role) |
| `GET` | `/api/admin/users/:id` | ADMIN | Detail pengguna |
| `PATCH` | `/api/admin/users/:id/status` | ADMIN | Mengaktifkan/menonaktifkan akun pengguna (`is_active`) |
| `PATCH` | `/api/admin/users/:id/role` | ADMIN | Mengubah role pengguna (`USER`, `EO`, `ADMIN`) |
| `GET` | `/api/admin/eo-applications` | ADMIN | Daftar seluruh pengajuan EO yang masuk |
| `GET` | `/api/admin/eo-applications/:id` | ADMIN | Detail lengkap pengajuan EO, dokumen, dan pengalaman |
| `PATCH` | `/api/admin/eo-applications/:id/review` | ADMIN | Review pengajuan EO (`APPROVED`, `REJECTED`, `NEED_REVISION`) |
| `GET` | `/api/admin/orders` | ADMIN | Memantau seluruh transaksi dan pesanan tiket di platform |
| `GET` | `/api/admin/audit-logs` | ADMIN | Memeriksa log aktivitas administratif |

---

## 3. RELASI DATABASE & STRUKTUR TABEL

1. **`users`**
   - Menyimpan akun pengguna, EO, dan Administrator.
   - Kolom: `id`, `name`, `email` (UNIQUE), `password` (bcrypt), `role` (ENUM: `USER`, `EO`, `ADMIN`), `is_active` (1/0), `created_at`.

2. **`eo_applications`**
   - Menyimpan pengajuan verifikasi menjadi Event Organizer.
   - Kolom: `id`, `user_id` (FK -> `users.id`), `organization_name`, `organization_type`, `responsible_name`, `phone`, `address`, `website`, `social_media`, `description`, `status` (ENUM: `PENDING`, `UNDER_REVIEW`, `NEED_REVISION`, `APPROVED`, `REJECTED`), `admin_notes`, `reviewed_by` (FK -> `users.id`), `reviewed_at`, `created_at`.

3. **`eo_application_experiences`**
   - Menyimpan riwayat pengalaman penyelenggaraan event.
   - Kolom: `id`, `application_id` (FK -> `eo_applications.id`), `event_name`, `event_date`, `event_location`, `organizer_role`, `evidence_url`, `description`.

4. **`eo_application_documents`**
   - Menyimpan berkas dokumen pendukung (KTP, NPWP, Portofolio).
   - Kolom: `id`, `application_id` (FK -> `eo_applications.id`), `document_type`, `original_name`, `file_path`.

5. **`concerts`**
   - Menyimpan data konser musik.
   - Kolom: `id`, `eo_id` (FK -> `users.id`), `title`, `artist`, `genre`, `location`, `venue`, `description`, `image_url`, `event_date`, `event_time`, `price`, `available_tickets`, `status` (ENUM: `DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `CANCELLED`, `COMPLETED`), `created_at`.

6. **`ticket_categories`**
   - Menyimpan kategori tiket untuk setiap konser (misal: Regular, VIP, VVIP).
   - Kolom: `id`, `concert_id` (FK -> `concerts.id`), `name`, `price`, `description`, `benefits`, `quota`.

7. **`concert_seats`**
   - Menyimpan denah / nomor kursi jika konser menggunakan numbered seating.
   - Kolom: `id`, `concert_id`, `ticket_category_id`, `seat_code`, `status` (ENUM: `AVAILABLE`, `RESERVED`, `SOLD`), `reserved_order_id`, `reserved_until`.

8. **`ticket_orders`**
   - Menyimpan pesanan tiket oleh user.
   - Kolom: `id`, `booking_code` (UNIQUE), `user_id` (FK -> `users.id`), `concert_id` (FK -> `concerts.id`), `total_amount`, `status` (ENUM: `PENDING`, `PAID`, `EXPIRED`, `CANCELLED`, `REFUNDED`), `expires_at`, `paid_at`, `created_at`.

9. **`order_items`**
   - Rincian item pesanan tiket.
   - Kolom: `id`, `order_id` (FK -> `ticket_orders.id`), `concert_id`, `ticket_category_id`, `category_name`, `quantity`, `unit_price`, `subtotal`.

10. **`payment_transactions`**
    - Data transaksi gateway pembayaran Midtrans.
    - Kolom: `id`, `order_id` (FK -> `ticket_orders.id`), `provider`, `transaction_id`, `snap_token`, `redirect_url`, `payment_type`, `transaction_status`, `fraud_status`, `gross_amount`, `transaction_time`, `settlement_time`, `expiry_time`, `notification_data`.

11. **`e_tickets`**
    - Tiket digital yang diterbitkan setelah pembayaran berhasil.
    - Kolom: `id`, `order_id` (FK -> `ticket_orders.id`), `order_item_id`, `user_id`, `concert_id`, `ticket_category_id`, `ticket_code` (UNIQUE), `qr_token` (UNIQUE, 64-char crypto hash), `status` (ENUM: `VALID`, `CHECKED_IN`, `CANCELLED`), `checked_in_at`, `created_at`.

12. **`user_favorites`**
    - Menyimpan daftar konser yang difavoritkan oleh user.
    - Kolom: `id`, `user_id`, `concert_id`, `created_at` (UNIQUE constraint pada `user_id` & `concert_id`).

13. **`admin_audit_logs`**
    - Catatan log tindakan administratif.
    - Kolom: `id`, `admin_id`, `action`, `target_type`, `target_id`, `details`, `ip_address`, `created_at`.

14. **`ticket_scan_logs`**
    - Riwayat scan tiket saat check-in di venue.
    - Kolom: `id`, `ticket_id`, `concert_id`, `scanned_by`, `scan_result` (ENUM: `SUCCESS`, `ALREADY_USED`, `INVALID_EVENT`, `TICKET_CANCELLED`, `INVALID_TOKEN`), `notes`, `scanned_at`.

---

## 4. CARA MENJALANKAN BACKEND

1. Masuk ke folder backend:
   ```powershell
   cd c:\Users\admin\tixtix\TicketTixora\backend
   ```

2. Pastikan file `.env` sudah sesuai:
   ```ini
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=tixtix
   PORT=5000
   JWT_SECRET=f47fe8b9c09cf4a41a983dcf1a90053475269cc11562839230e845c3ca270bb0b88db5fd506c680563752fb6470269d72d45bc1b63c14bc54e4fad6ee7be26cb
   MIDTRANS_SERVER_KEY=SB-Mid-server-dFExFyTNsKEilZTbkCLEGq5z
   MIDTRANS_CLIENT_KEY=SB-Mid-client-d8fau-HVlS~3~d3-4wxXBRQ8
   MIDTRANS_IS_PRODUCTION=false
   FRONTEND_URL=http://localhost:3000
   ```

3. Jalankan server:
   ```powershell
   npm start
   ```
   Atau mode development dengan auto-reload:
   ```powershell
   npm run dev
   ```

4. Uji koneksi:
   - Root API: `http://localhost:5000/`
   - Test Koneksi Database: `http://localhost:5000/api/test-db`
