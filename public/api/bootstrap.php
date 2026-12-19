<?php
declare(strict_types=1);

if (basename($_SERVER['PHP_SELF'] ?? '') === 'bootstrap.php') {
    http_response_code(403);
    exit('Forbidden');
}

if (!defined('NON_JSON_ENDPOINT')) {
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
}

function loadAppConfig(): array
{
    $path = __DIR__ . '/config.php';
    if (!file_exists($path)) {
        $examplePath = __DIR__ . '/config.example.php';
        if (file_exists($examplePath)) {
            $cfg = require $examplePath;
            return is_array($cfg) ? $cfg : [];
        }
        return [];
    }
    $cfg = require $path;
    return is_array($cfg) ? $cfg : [];
}

function hasConfigFile(): bool
{
    return file_exists(__DIR__ . '/config.php');
}

function isDatabaseConfigured(array $cfg): bool
{
    if (!hasConfigFile()) {
        return false;
    }
    $dbName = trim((string)($cfg['db_name'] ?? ''));
    $dbUser = trim((string)($cfg['db_user'] ?? ''));
    return $dbName !== '' &&
        $dbUser !== '' &&
        strpos($dbName, 'CHANGE_ME') === false &&
        strpos($dbUser, 'CHANGE_ME') === false;
}

function getDbConnection(array $cfg): PDO
{
    if (!extension_loaded('pdo_mysql')) {
        throw new RuntimeException('افزونه pdo_mysql روی PHP هاست فعال نیست.');
    }

    $host = trim((string)($cfg['db_host'] ?? 'localhost')) ?: 'localhost';
    $port = (int)($cfg['db_port'] ?? 3306);
    $name = trim((string)($cfg['db_name'] ?? ''));
    $user = trim((string)($cfg['db_user'] ?? ''));
    $pass = (string)($cfg['db_pass'] ?? '');

    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];

    try {
        $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";
        $pdo = new PDO($dsn, $user, $pass, $options);
    } catch (PDOException $e) {
        if ($host === 'localhost') {
            $fallbackDsn = "mysql:host=127.0.0.1;port={$port};dbname={$name};charset=utf8mb4";
            $pdo = new PDO($fallbackDsn, $user, $pass, $options);
        } else {
            throw $e;
        }
    }

    ensureCatalogTable($pdo);
    ensureOrdersTable($pdo);
    ensureAnalyticsTable($pdo);
    return $pdo;
}

function ensureCatalogTable(PDO $pdo): void
{
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `catalog_items` (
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
}

function ensureOrdersTable(PDO $pdo): void
{
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `orders` (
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
}

function ensureAnalyticsTable(PDO $pdo): void
{
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `analytics_daily` (
            `site_id` VARCHAR(64) NOT NULL,
            `target_id` VARCHAR(64) NOT NULL,
            `stat_date` DATE NOT NULL,
            `views_count` INT UNSIGNED NOT NULL DEFAULT 0,
            `cart_adds` INT UNSIGNED NOT NULL DEFAULT 0,
            `phone_clicks` INT UNSIGNED NOT NULL DEFAULT 0,
            `whatsapp_clicks` INT UNSIGNED NOT NULL DEFAULT 0,
            PRIMARY KEY (`site_id`, `target_id`, `stat_date`),
            KEY `idx_analytics_site_date` (`site_id`, `stat_date`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
}

function jsonResponse(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function isHttpsRequest(): bool
{
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        return true;
    }
    if (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https') {
        return true;
    }
    return ((int)($_SERVER['SERVER_PORT'] ?? 80)) === 443;
}

const AUTH_COOKIE_NAME = 'zigurat_admin_session';

function createAuthToken(string $username, string $secret, int $ttlSeconds = 604800): string
{
    $exp = time() + $ttlSeconds;
    $payload = base64_encode((string)json_encode(['u' => $username, 'exp' => $exp]));
    $sig = hash_hmac('sha256', $payload, $secret);
    return $payload . '.' . $sig;
}

function setAuthCookie(string $token, int $ttlSeconds = 604800): void
{
    setcookie(AUTH_COOKIE_NAME, $token, [
        'expires' => time() + $ttlSeconds,
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function clearAuthCookie(): void
{
    setcookie(AUTH_COOKIE_NAME, '', [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => isHttpsRequest(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function getAuthenticatedAdmin(array $cfg): ?string
{
    $token = (string)($_COOKIE[AUTH_COOKIE_NAME] ?? '');
    if ($token === '' || strpos($token, '.') === false) {
        return null;
    }

    [$payload, $sig] = explode('.', $token, 2);
    $secret = (string)($cfg['app_secret'] ?? '');
    if ($secret === '') {
        return null;
    }

    $expected = hash_hmac('sha256', $payload, $secret);
    if (!hash_equals($expected, $sig)) {
        return null;
    }

    $data = json_decode((string)base64_decode($payload, true), true);
    if (!is_array($data) || empty($data['u']) || empty($data['exp'])) {
        return null;
    }

    if ((int)$data['exp'] < time()) {
        return null;
    }

    return (string)$data['u'];
}

function requireAdminAuth(array $cfg): string
{
    $user = getAuthenticatedAdmin($cfg);
    if ($user === null) {
        jsonResponse([
            'ok' => false,
            'error' => 'برای انجام این عملیات باید وارد پنل مدیریت شوید.',
        ], 401);
    }
    return $user;
}

function normalizeSiteId(string $raw, array $cfg): string
{
    $fallback = (string)($cfg['site_id'] ?? 'zigurat-zafaraniyeh');
    $clean = strtolower(preg_replace('/[^a-zA-Z0-9_-]/', '-', trim($raw)) ?? '');
    return $clean !== '' ? $clean : $fallback;
}

function buildUniqueSlug(PDO $pdo, string $siteId, string $rawTitleOrSlug, ?string $excludeId = null): string
{
    $ascii = strtolower(trim($rawTitleOrSlug));
    $ascii = preg_replace('/[^a-z0-9\s-]/', '', $ascii) ?? '';
    $ascii = preg_replace('/\s+/', '-', trim($ascii)) ?? '';
    $ascii = preg_replace('/-+/', '-', $ascii) ?? '';
    $base = $ascii !== '' ? substr($ascii, 0, 120) : ('item-' . base_convert((string)time(), 10, 36));

    $candidate = $base;
    $counter = 2;

    while (true) {
        if ($excludeId !== null) {
            $stmt = $pdo->prepare('SELECT COUNT(*) FROM catalog_items WHERE site_id = ? AND slug = ? AND id != ?');
            $stmt->execute([$siteId, $candidate, $excludeId]);
        } else {
            $stmt = $pdo->prepare('SELECT COUNT(*) FROM catalog_items WHERE site_id = ? AND slug = ?');
            $stmt->execute([$siteId, $candidate]);
        }

        if ((int)$stmt->fetchColumn() === 0) {
            return $candidate;
        }
        $candidate = $base . '-' . $counter;
        $counter++;
    }
}

function normalizeOrderStatus(?string $raw): string
{
    $status = trim((string)$raw);
    $allowed = ['new', 'confirmed', 'in_progress', 'completed', 'cancelled'];
    return in_array($status, $allowed, true) ? $status : 'new';
}

function rowToCatalogItem(array $row): array
{
    $images = json_decode((string)($row['images_json'] ?? '[]'), true);
    $includes = json_decode((string)($row['includes_json'] ?? '[]'), true);

    return [
        'id' => (string)$row['id'],
        'slug' => (string)$row['slug'],
        'sku' => (string)($row['sku'] ?? ''),
        'kind' => (string)$row['kind'] === 'service' ? 'service' : 'product',
        'category' => (string)($row['category'] ?? 'bbq_fire'),
        'title' => (string)$row['title'],
        'subtitle' => (string)($row['subtitle'] ?? ''),
        'unitLabel' => (string)($row['unit_label'] ?? ''),
        'priceToman' => (int)$row['price_toman'],
        'deliveryEstimate' => (string)($row['delivery_estimate'] ?? ''),
        'featured' => (bool)$row['featured'],
        'inStock' => (bool)$row['in_stock'],
        'isDemo' => (bool)$row['is_demo'],
        'images' => is_array($images) ? array_values($images) : [],
        'description' => (string)$row['description'],
        'includes' => is_array($includes) ? array_values($includes) : [],
        'zoneNote' => (string)($row['zone_note'] ?? ''),
        'createdAt' => (string)($row['created_at'] ?? ''),
        'updatedAt' => (string)($row['updated_at'] ?? ''),
    ];
}

function rowToOrderRecord(array $row): array
{
    $items = json_decode((string)($row['items_json'] ?? '[]'), true);

    return [
        'id' => (string)$row['id'],
        'orderCode' => (string)$row['order_code'],
        'customerName' => (string)$row['customer_name'],
        'customerPhone' => (string)$row['customer_phone'],
        'zafaraniehZone' => (string)$row['zafaranieh_zone'],
        'villaAddress' => (string)$row['villa_address'],
        'preferredDateLabel' => (string)$row['preferred_date_label'],
        'preferredSlot' => (string)$row['preferred_slot'],
        'paymentMethod' => (string)$row['payment_method'],
        'notes' => (string)$row['notes'],
        'items' => is_array($items) ? array_values($items) : [],
        'totalToman' => (int)$row['total_toman'],
        'status' => normalizeOrderStatus((string)($row['status'] ?? 'new')),
        'createdAt' => (string)($row['created_at'] ?? ''),
        'updatedAt' => (string)($row['updated_at'] ?? ''),
    ];
}

function getRequestOrigin(): string
{
    $scheme = isHttpsRequest() ? 'https' : 'http';
    $host = trim((string)($_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? 'zigurat.shop'));
    return $scheme . '://' . $host;
}
