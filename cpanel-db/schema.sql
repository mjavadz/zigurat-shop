-- ZIGURAT SHOP (zigurat.shop) — MySQL Schema
-- Import this file into phpMyAdmin in cPanel after creating your database.

CREATE TABLE IF NOT EXISTS `catalog_items` (
  `id` VARCHAR(64) NOT NULL,
  `site_id` VARCHAR(64) NOT NULL,
  `slug` VARCHAR(160) NOT NULL,
  `sku` VARCHAR(32) NOT NULL DEFAULT '',
  `kind` VARCHAR(24) NOT NULL DEFAULT 'product',
  `category` VARCHAR(48) NOT NULL DEFAULT 'bbq_fire',
  `title` VARCHAR(255) NOT NULL,
  `subtitle` VARCHAR(500) NOT NULL DEFAULT '',
  `unit_label` VARCHAR(160) NOT NULL DEFAULT '',
  `price_toman` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `delivery_estimate` VARCHAR(160) NOT NULL DEFAULT '',
  `featured` TINYINT(1) NOT NULL DEFAULT 0,
  `in_stock` TINYINT(1) NOT NULL DEFAULT 1,
  `is_demo` TINYINT(1) NOT NULL DEFAULT 0,
  `images_json` LONGTEXT NOT NULL,
  `description` TEXT NOT NULL,
  `includes_json` LONGTEXT NOT NULL,
  `zone_note` VARCHAR(255) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_site_slug` (`site_id`, `slug`),
  KEY `idx_site_kind_cat` (`site_id`, `kind`, `category`),
  KEY `idx_site_featured` (`site_id`, `featured`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` VARCHAR(64) NOT NULL,
  `site_id` VARCHAR(64) NOT NULL,
  `order_code` VARCHAR(32) NOT NULL,
  `customer_name` VARCHAR(160) NOT NULL,
  `customer_phone` VARCHAR(64) NOT NULL,
  `zafaranieh_zone` VARCHAR(160) NOT NULL DEFAULT '',
  `villa_address` TEXT NOT NULL,
  `preferred_date_label` VARCHAR(160) NOT NULL DEFAULT '',
  `preferred_slot` VARCHAR(160) NOT NULL DEFAULT '',
  `payment_method` VARCHAR(32) NOT NULL DEFAULT 'pos_on_delivery',
  `notes` TEXT NOT NULL,
  `items_json` LONGTEXT NOT NULL,
  `total_toman` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `status` VARCHAR(24) NOT NULL DEFAULT 'new',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_orders_site_status` (`site_id`, `status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `analytics_daily` (
  `site_id` VARCHAR(64) NOT NULL,
  `target_id` VARCHAR(64) NOT NULL,
  `stat_date` DATE NOT NULL,
  `views_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `cart_adds` INT UNSIGNED NOT NULL DEFAULT 0,
  `phone_clicks` INT UNSIGNED NOT NULL DEFAULT 0,
  `whatsapp_clicks` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`site_id`, `target_id`, `stat_date`),
  KEY `idx_analytics_site_date` (`site_id`, `stat_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
