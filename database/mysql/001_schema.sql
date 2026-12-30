-- =============================================================================
-- Rudrabyte CMS & CRM — MySQL 8.0+ / MariaDB 10.6+ Schema (20 tables)
-- =============================================================================
-- Notes:
-- - Compatible with both MySQL 8.0+ and MariaDB 10.6+.
-- - UUIDs are stored as CHAR(36) and generated in application code.
-- - Timestamps are stored as DATETIME(3) in UTC.
-- - Booleans are stored as TINYINT(1) (0 = false, 1 = true).
-- - JSON columns intentionally omit literal/expression defaults for cross-
--   engine compatibility; the server layer supplies default [] / {} values.
-- - Row-level security (previously in Postgres) is enforced in server code:
--   see backend/db/mysql-queries.server.ts and backend/lib/audit.server.ts.
-- =============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- -----------------------------------------------------------------------------
-- 1. Authentication & Authorization (replaces Supabase Auth)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `users` (
  `id` CHAR(36) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_sign_in_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_uk` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_roles` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `role` ENUM('super_admin', 'admin', 'content_editor', 'project_manager', 'lead_manager') NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_roles_user_role_uk` (`user_id`, `role`),
  KEY `user_roles_user_id_idx` (`user_id`),
  CONSTRAINT `user_roles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sessions` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `last_seen_at` DATETIME(3) NULL,
  `user_agent` VARCHAR(255) NULL,
  `ip_hash` VARCHAR(128) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `sessions_token_hash_uk` (`token_hash`),
  KEY `sessions_user_id_idx` (`user_id`),
  KEY `sessions_expires_at_idx` (`expires_at`),
  CONSTRAINT `sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `password_reset_tokens` (
  `id` CHAR(36) NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `used_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `password_reset_tokens_token_hash_uk` (`token_hash`),
  KEY `password_reset_tokens_user_id_idx` (`user_id`),
  CONSTRAINT `password_reset_tokens_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `login_attempts` (
  `id` CHAR(36) NOT NULL,
  `identifier` VARCHAR(128) NOT NULL,
  `successful` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `login_attempts_identifier_created_idx` (`identifier`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 2. CRM & Audit Logs
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `leads` (
  `id` CHAR(36) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `company` VARCHAR(200) NULL,
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(60) NULL,
  `service` VARCHAR(191) NOT NULL,
  `message` TEXT NOT NULL,
  `budget` VARCHAR(160) NULL,
  `project_type` VARCHAR(160) NULL,
  `preferred_contact_method` VARCHAR(160) NULL,
  `timeline` VARCHAR(160) NULL,
  `referral_source` VARCHAR(160) NULL,
  `status` ENUM('NEW', 'CONTACTED', 'DISCUSSION', 'PROPOSAL', 'WON', 'LOST') NOT NULL DEFAULT 'NEW',
  `source` VARCHAR(160) NOT NULL DEFAULT 'Contact form',
  `assigned_to` VARCHAR(160) NULL,
  `follow_up_at` DATE NULL,
  `ip_hash` VARCHAR(128) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `leads_created_at_idx` (`created_at`),
  KEY `leads_status_idx` (`status`),
  KEY `leads_service_idx` (`service`),
  KEY `leads_email_idx` (`email`),
  KEY `leads_ip_hash_created_idx` (`ip_hash`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lead_notes` (
  `id` CHAR(36) NOT NULL,
  `lead_id` CHAR(36) NOT NULL,
  `note` TEXT NOT NULL,
  `kind` VARCHAR(40) NOT NULL DEFAULT 'note',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `lead_notes_lead_id_created_idx` (`lead_id`, `created_at`),
  CONSTRAINT `lead_notes_lead_id_fkey` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` CHAR(36) NOT NULL,
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(100) NOT NULL,
  `entity_id` VARCHAR(64) NULL,
  `user_id` CHAR(36) NULL,
  `metadata` JSON NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `audit_logs_created_at_idx` (`created_at`),
  KEY `audit_logs_entity_idx` (`entity_type`, `entity_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 3. CMS Content Tables
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `services` (
  `id` CHAR(36) NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `title` VARCHAR(300) NOT NULL,
  `category` VARCHAR(160) NOT NULL DEFAULT '',
  `short_description` TEXT NOT NULL,
  `description` LONGTEXT NOT NULL,
  `hero_image` VARCHAR(1000) NULL,
  `gallery` JSON NOT NULL,
  `features` JSON NOT NULL,
  `benefits` JSON NOT NULL,
  `process` JSON NOT NULL,
  `faqs` JSON NOT NULL,
  `problems` JSON NOT NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `cta_text` VARCHAR(300) NOT NULL DEFAULT '',
  `cta_href` VARCHAR(1000) NULL,
  `seo_title` VARCHAR(300) NOT NULL DEFAULT '',
  `seo_description` TEXT NOT NULL,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `show_on_home` TINYINT(1) NOT NULL DEFAULT 1,
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `services_slug_uk` (`slug`),
  KEY `services_published_sort_idx` (`is_published`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `projects` (
  `id` CHAR(36) NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `title` VARCHAR(300) NOT NULL,
  `category` VARCHAR(160) NULL,
  `client_name` VARCHAR(300) NOT NULL DEFAULT '',
  `overview` TEXT NOT NULL,
  `challenge` LONGTEXT NOT NULL,
  `solution` LONGTEXT NOT NULL,
  `outcome` LONGTEXT NOT NULL,
  `industry` VARCHAR(200) NOT NULL DEFAULT '',
  `objectives` LONGTEXT NOT NULL,
  `strategy` LONGTEXT NOT NULL,
  `is_case_study` TINYINT(1) NOT NULL DEFAULT 0,
  `services` JSON NOT NULL,
  `technologies` JSON NOT NULL,
  `main_image` VARCHAR(1000) NULL,
  `gallery` JSON NOT NULL,
  `video_url` VARCHAR(1000) NULL,
  `external_url` VARCHAR(1000) NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_demo` TINYINT(1) NOT NULL DEFAULT 0,
  `seo_title` VARCHAR(300) NOT NULL DEFAULT '',
  `seo_description` TEXT NOT NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `projects_slug_uk` (`slug`),
  KEY `projects_published_sort_idx` (`is_published`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `posts` (
  `id` CHAR(36) NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `title` VARCHAR(300) NOT NULL,
  `category` VARCHAR(160) NOT NULL DEFAULT '',
  `tags` JSON NOT NULL,
  `excerpt` TEXT NOT NULL,
  `author` VARCHAR(200) NOT NULL DEFAULT '',
  `content` LONGTEXT NOT NULL,
  `cover_image` VARCHAR(1000) NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `published_at` DATETIME(3) NULL,
  `seo_title` VARCHAR(300) NOT NULL DEFAULT '',
  `seo_description` TEXT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `posts_slug_uk` (`slug`),
  KEY `posts_published_at_idx` (`is_published`, `published_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `testimonials` (
  `id` CHAR(36) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `role` VARCHAR(200) NOT NULL DEFAULT '',
  `company` VARCHAR(200) NOT NULL DEFAULT '',
  `quote` TEXT NOT NULL,
  `avatar` VARCHAR(1000) NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `testimonials_published_sort_idx` (`is_published`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `team_members` (
  `id` CHAR(36) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `role` VARCHAR(200) NOT NULL DEFAULT '',
  `bio` TEXT NOT NULL,
  `photo` VARCHAR(1000) NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `team_members_published_sort_idx` (`is_published`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `client_logos` (
  `id` CHAR(36) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `logo` VARCHAR(1000) NULL,
  `url` VARCHAR(1000) NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `client_logos_published_sort_idx` (`is_published`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pricing_plans` (
  `id` CHAR(36) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `price` VARCHAR(120) NOT NULL DEFAULT '',
  `period` VARCHAR(120) NOT NULL DEFAULT '',
  `description` TEXT NOT NULL,
  `features` JSON NOT NULL,
  `cta_text` VARCHAR(200) NOT NULL DEFAULT '',
  `cta_href` VARCHAR(1000) NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `pricing_plans_published_sort_idx` (`is_published`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `faqs` (
  `id` CHAR(36) NOT NULL,
  `question` VARCHAR(500) NOT NULL,
  `answer` TEXT NOT NULL,
  `category` VARCHAR(160) NOT NULL DEFAULT '',
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `faqs_published_sort_idx` (`is_published`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pages` (
  `id` CHAR(36) NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `title` VARCHAR(300) NOT NULL,
  `draft` JSON NOT NULL,
  `published` JSON NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `is_system` TINYINT(1) NOT NULL DEFAULT 0,
  `seo_title` VARCHAR(300) NOT NULL DEFAULT '',
  `seo_description` TEXT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `pages_slug_uk` (`slug`),
  KEY `pages_published_idx` (`is_published`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `saved_sections` (
  `id` CHAR(36) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `section` JSON NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `media` (
  `id` CHAR(36) NOT NULL,
  `name` VARCHAR(300) NOT NULL,
  `url` VARCHAR(1000) NOT NULL,
  `path` VARCHAR(500) NULL,
  `mime_type` VARCHAR(120) NOT NULL DEFAULT '',
  `size` INT NOT NULL DEFAULT 0,
  `alt` VARCHAR(500) NOT NULL DEFAULT '',
  `folder` VARCHAR(120) NOT NULL DEFAULT '',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `media_created_at_idx` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `site_settings` (
  `key` VARCHAR(64) NOT NULL,
  `value` JSON NOT NULL,
  `is_public` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
