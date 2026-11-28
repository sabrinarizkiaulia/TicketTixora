-- =====================================================================
-- TICKET TIXORA - DATABASE AUDIT SCRIPT
-- Database: tixtix
-- Jalankan skrip ini di MySQL Workbench untuk memeriksa kondisi aktual database.
-- =====================================================================

USE tixtix;

-- 1. INFORMASI DATABASE & SERVER
SELECT 
    DATABASE() AS current_database,
    VERSION() AS mysql_version,
    USER() AS current_user,
    NOW() AS current_server_time;

-- 2. DAFTAR SELURUH TABEL
SHOW TABLES;

-- 3. CEK STRUKTUR TABEL UTAMA
DESCRIBE users;
DESCRIBE concerts;
DESCRIBE ticket_categories;
DESCRIBE concert_seats;
DESCRIBE eo_applications;
DESCRIBE eo_application_experiences;
DESCRIBE eo_application_documents;
DESCRIBE ticket_orders;
DESCRIBE order_items;
DESCRIBE payment_transactions;
DESCRIBE e_tickets;

-- 4. CEK APAKAH TABEL TAMBAHAN SUDAH ADA
SHOW TABLES LIKE 'user_favorites';
SHOW TABLES LIKE 'admin_audit_logs';
SHOW TABLES LIKE 'ticket_scan_logs';

-- 5. CEK JUMLAH DATA AKTUAL PADA MASING-MASING TABEL
SELECT 'users' AS table_name, COUNT(*) AS total_rows FROM users
UNION ALL
SELECT 'concerts', COUNT(*) FROM concerts
UNION ALL
SELECT 'ticket_categories', COUNT(*) FROM ticket_categories
UNION ALL
SELECT 'concert_seats', COUNT(*) FROM concert_seats
UNION ALL
SELECT 'eo_applications', COUNT(*) FROM eo_applications
UNION ALL
SELECT 'eo_application_experiences', COUNT(*) FROM eo_application_experiences
UNION ALL
SELECT 'eo_application_documents', COUNT(*) FROM eo_application_documents
UNION ALL
SELECT 'ticket_orders', COUNT(*) FROM ticket_orders
UNION ALL
SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL
SELECT 'payment_transactions', COUNT(*) FROM payment_transactions
UNION ALL
SELECT 'e_tickets', COUNT(*) FROM e_tickets;

-- 6. CEK ENUM DAN TIPE DATA KOLOM KRUSIAL
SELECT 
    TABLE_NAME, 
    COLUMN_NAME, 
    DATA_TYPE, 
    COLUMN_TYPE, 
    IS_NULLABLE, 
    COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'tixtix'
  AND COLUMN_NAME IN ('role', 'status', 'is_active', 'transaction_status')
ORDER BY TABLE_NAME, COLUMN_NAME;

-- 7. CEK SELURUH FOREIGN KEY RELASI ANTAR TABEL
SELECT 
    CONSTRAINT_NAME,
    TABLE_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'tixtix'
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME;

-- 8. CEK USER BERDASARKAN ROLE
SELECT id, name, email, role, is_active, created_at 
FROM users 
ORDER BY id ASC;

-- 9. CEK PENGAJUAN EO TERBARU
SELECT id, user_id, organization_name, responsible_name, phone, status, created_at 
FROM eo_applications 
ORDER BY id DESC 
LIMIT 5;

-- 10. CEK TRANSAKSI PEMBAYARAN TERBARU
SELECT o.id AS order_id, o.booking_code, o.status AS order_status, o.total_amount,
       pt.transaction_status, pt.payment_type, pt.snap_token
FROM ticket_orders o
LEFT JOIN payment_transactions pt ON pt.order_id = o.id
ORDER BY o.id DESC 
LIMIT 5;
