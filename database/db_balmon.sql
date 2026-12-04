-- ============================================================================
-- DATABASE & TABEL PENGADUAN — BALAI MONITOR SFRID KELAS II PADANG
-- Cara impor di phpMyAdmin:
-- 1. Buka http://localhost/phpmyadmin
-- 2. Klik tab "Import"
-- 3. Pilih file database/db_balmon.sql ini lalu klik "Import / Go"
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `db_balmon`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `db_balmon`;

CREATE TABLE IF NOT EXISTS `pengaduan` (
  `id_pengaduan` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nama` VARCHAR(120) NOT NULL,
  `instansi` VARCHAR(150) NULL DEFAULT NULL,
  `email` VARCHAR(160) NOT NULL,
  `topik` VARCHAR(120) NOT NULL,
  `pesan` TEXT NULL,
  `tanggal_pengaduan` DATETIME NOT NULL,
  `status_pengaduan` ENUM('Baru', 'Diproses', 'Selesai') NOT NULL DEFAULT 'Baru',
  `email_terkirim` TINYINT(1) NOT NULL DEFAULT 0,
  `ip_address` VARCHAR(45) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_pengaduan`),
  INDEX `idx_pengaduan_status` (`status_pengaduan`),
  INDEX `idx_pengaduan_tanggal` (`tanggal_pengaduan`),
  INDEX `idx_pengaduan_topik` (`topik`),
  INDEX `idx_pengaduan_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
