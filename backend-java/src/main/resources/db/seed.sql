-- Standalone MySQL 8+ Seed script for CLI execution:
-- mysql -u root -p < backend-java/src/main/resources/db/seed.sql

USE siskanri;
SOURCE migration/V2__seed_chitkara.sql;
