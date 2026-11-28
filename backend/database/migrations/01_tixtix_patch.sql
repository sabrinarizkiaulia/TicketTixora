-- =====================================================================
-- TICKET TIXORA - SAFE DATABASE MIGRATION & PATCH
-- Database: tixtix
-- Aman dijalankan berulang kali (Idempotent). Tidak menghapus data lama.
-- =====================================================================

USE tixtix;

-- 1. PASTIKAN KOLOM is_active PADA TABEL users
SET @col_exists := (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'tixtix' 
      AND TABLE_NAME = 'users' 
      AND COLUMN_NAME = 'is_active'
);

SET @stmt := IF(
    @col_exists = 0,
    'ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER role',
    'SELECT "Kolom is_active pada tabel users sudah tersedia" AS notice'
);

PREPARE s FROM @stmt;
EXECUTE s;
DEALLOCATE PREPARE s;


-- 2. PASTIKAN KOLOM eo_id PADA TABEL concerts
SET @col_eo_exists := (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'tixtix' 
      AND TABLE_NAME = 'concerts' 
      AND COLUMN_NAME = 'eo_id'
);

SET @stmt_eo := IF(
    @col_eo_exists = 0,
    'ALTER TABLE concerts ADD COLUMN eo_id INT NULL AFTER id, ADD CONSTRAINT fk_concerts_eo FOREIGN KEY (eo_id) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE',
    'SELECT "Kolom eo_id pada tabel concerts sudah tersedia" AS notice'
);

PREPARE s_eo FROM @stmt_eo;
EXECUTE s_eo;
DEALLOCATE PREPARE s_eo;


-- 3. PERLUAS ENUM STATUS CONCERTS SUPAYA MENDUKUNG PENDING_REVIEW & COMPLETED
ALTER TABLE concerts 
MODIFY COLUMN status ENUM('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'CANCELLED', 'COMPLETED') 
NOT NULL DEFAULT 'DRAFT';


-- 4. TABEL USER FAVORITES (UNTUK FITUR FAVORIT KONSER USER)
CREATE TABLE IF NOT EXISTS user_favorites (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    concert_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_fav_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    CONSTRAINT fk_fav_concert
        FOREIGN KEY (concert_id) REFERENCES concerts(id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    UNIQUE KEY uq_user_concert (user_id, concert_id),
    INDEX idx_fav_user (user_id),
    INDEX idx_fav_concert (concert_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- 5. TABEL AUDIT LOG ADMIN (UNTUK PENCATATAN AKTIVITAS ADMIN)
CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT NOT NULL,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id INT NULL,
    details JSON NULL,
    ip_address VARCHAR(45) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_audit_admin
        FOREIGN KEY (admin_id) REFERENCES users(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    INDEX idx_audit_admin (admin_id),
    INDEX idx_audit_target (target_type, target_id),
    INDEX idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- 6. TABEL LOG SCAN TIKET (UNTUK RIWAYAT CHECK-IN OLEH EO/ADMIN)
CREATE TABLE IF NOT EXISTS ticket_scan_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ticket_id INT NOT NULL,
    concert_id INT NOT NULL,
    scanned_by INT NOT NULL,
    scan_result ENUM('SUCCESS', 'ALREADY_USED', 'INVALID_EVENT', 'TICKET_CANCELLED', 'INVALID_TOKEN') NOT NULL,
    notes VARCHAR(255) NULL,
    scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_scan_ticket
        FOREIGN KEY (ticket_id) REFERENCES e_tickets(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_scan_concert
        FOREIGN KEY (concert_id) REFERENCES concerts(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_scan_user
        FOREIGN KEY (scanned_by) REFERENCES users(id)
        ON DELETE RESTRICT,

    INDEX idx_scan_ticket (ticket_id),
    INDEX idx_scan_concert (concert_id),
    INDEX idx_scan_user (scanned_by),
    INDEX idx_scan_time (scanned_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- 7. PASTIKAN INDEX PENTING PADA TABEL UTAMA UNTUK PERFORMA QUERY
-- Index pada ticket_orders
SET @idx_order_user := (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = 'tixtix' 
      AND TABLE_NAME = 'ticket_orders' 
      AND INDEX_NAME = 'idx_order_user_status'
);
SET @stmt_idx := IF(
    @idx_order_user = 0,
    'CREATE INDEX idx_order_user_status ON ticket_orders (user_id, status)',
    'SELECT "Index idx_order_user_status sudah ada" AS notice'
);
PREPARE s_idx FROM @stmt_idx;
EXECUTE s_idx;
DEALLOCATE PREPARE s_idx;

-- Index pada e_tickets
SET @idx_ticket_user := (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = 'tixtix' 
      AND TABLE_NAME = 'e_tickets' 
      AND INDEX_NAME = 'idx_ticket_user_status'
);
SET @stmt_idx2 := IF(
    @idx_ticket_user = 0,
    'CREATE INDEX idx_ticket_user_status ON e_tickets (user_id, status)',
    'SELECT "Index idx_ticket_user_status sudah ada" AS notice'
);
PREPARE s_idx2 FROM @stmt_idx2;
EXECUTE s_idx2;
DEALLOCATE PREPARE s_idx2;

-- Index pada qr_token di e_tickets
SET @idx_ticket_qr := (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = 'tixtix' 
      AND TABLE_NAME = 'e_tickets' 
      AND INDEX_NAME = 'idx_ticket_qr_token'
);
SET @stmt_idx3 := IF(
    @idx_ticket_qr = 0,
    'CREATE INDEX idx_ticket_qr_token ON e_tickets (qr_token)',
    'SELECT "Index idx_ticket_qr_token sudah ada" AS notice'
);
PREPARE s_idx3 FROM @stmt_idx3;
EXECUTE s_idx3;
DEALLOCATE PREPARE s_idx3;

SELECT 'Migration Patch tixtix berhasil disiapkan dan siap digunakan!' AS status;
