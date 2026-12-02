-- Standalone MySQL 8+ DDL script for CLI execution:
-- mysql -u root -p < backend-java/src/main/resources/db/schema.sql

CREATE DATABASE IF NOT EXISTS siskanri
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE siskanri;

SOURCE migration/V1__schema.sql;
