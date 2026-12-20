<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Tehran');

if (basename($_SERVER['PHP_SELF'] ?? '') === 'bootstrap.php') {
    http_response_code(403);
    exit('Forbidden');
}

if (!defined('NON_JSON_ENDPOINT')) {
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: no-referrer');
    header('Content-Security-Policy: default-src \'none\'; frame-ancestors \'none\'');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
}

// Never leak PHP errors / stack traces into API responses
ini_set('display_errors', '0');
ini_set('log_errors', '1');

set_exception_handler(static function (Throwable $e): void {
    error_log('[zigurat-api] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode(['ok' => false, 'error' => 'خطای داخلی سرور. لطفاً دوباره تلاش کنید.'], JSON_UNESCAPED_UNICODE);
    exit;
});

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

    // NOTE: schema is created/upgraded by cpanel-db/schema.sql or api/migrate.php,
    // never on every request (DDL on shared hosting is expensive).
    return $pdo;
}

/**
 * Idempotent schema upgrade for existing installations.
 * Safe to run repeatedly; returns a list of applied changes.
 */
function migrateDatabase(PDO $pdo): array
{
    $applied = [];

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `login_attempts` (
            `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            `ip` VARCHAR(64) NOT NULL,
            `username` VARCHAR(120) NOT NULL DEFAULT '',
            `attempted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_attempts_lookup` (`ip`, `username`, `attempted_at`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $columnExists = static function (string $table, string $column) use ($pdo): bool {
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?'
        );
        $stmt->execute([$table, $column]);
        return (int)$stmt->fetchColumn() > 0;
    };

    $indexExists = static function (string $table, string $index) use ($pdo): bool {
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM information_schema.STATISTICS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?'
        );
        $stmt->execute([$table, $index]);
        return (int)$stmt->fetchColumn() > 0;
    };

    if (!$columnExists('catalog_items', 'sort_order')) {
        $pdo->exec('ALTER TABLE `catalog_items` ADD COLUMN `sort_order` INT NOT NULL DEFAULT 0 AFTER `featured`');
        $pdo->exec('ALTER TABLE `catalog_items` ADD KEY `idx_site_sort` (`site_id`, `sort_order`, `featured`)');
        $applied[] = 'catalog_items.sort_order';
    }

    if (!$indexExists('orders', 'uniq_orders_site_code')) {
        // Drop duplicates (keep the oldest) before adding the unique key.
        $pdo->exec(
            'DELETE o1 FROM `orders` o1
             JOIN `orders` o2
               ON o1.site_id = o2.site_id
              AND o1.order_code = o2.order_code
              AND o1.id > o2.id'
        );
        $pdo->exec('ALTER TABLE `orders` ADD UNIQUE KEY `uniq_orders_site_code` (`site_id`, `order_code`)');
        $applied[] = 'orders.uniq_orders_site_code';
    }

    if (!$indexExists('orders', 'idx_orders_phone')) {
        $pdo->exec('ALTER TABLE `orders` ADD KEY `idx_orders_phone` (`site_id`, `customer_phone`)');
        $applied[] = 'orders.idx_orders_phone';
    }

    if (!$indexExists('orders', 'idx_orders_created')) {
        $pdo->exec('ALTER TABLE `orders` ADD KEY `idx_orders_created` (`site_id`, `created_at`)');
        $applied[] = 'orders.idx_orders_created';
    }

    if (!$indexExists('analytics_daily', 'idx_analytics_target')) {
        $pdo->exec('ALTER TABLE `analytics_daily` ADD KEY `idx_analytics_target` (`site_id`, `target_id`)');
        $applied[] = 'analytics_daily.idx_analytics_target';
    }

    return $applied;
}

function hasSortOrderColumn(PDO $pdo): bool
{
    static $exists = null;
    if ($exists !== null) {
        return $exists;
    }
    try {
        $stmt = $pdo->query(
            "SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'catalog_items' AND COLUMN_NAME = 'sort_order'"
        );
        $exists = (int)$stmt->fetchColumn() > 0;
    } catch (Throwable $e) {
        $exists = false;
    }
    return $exists;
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
    if (strlen($raw) > 512 * 1024) {
        jsonResponse(['ok' => false, 'error' => 'حجم درخواست بیش از حد مجاز است.'], 413);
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
    $payload = base64_encode((string)json_encode(['u' => $username, 'exp' => $exp, 'iat' => time()]));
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
    if ($secret === '' || strpos($secret, 'CHANGE_ME') !== false) {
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
        'sortOrder' => (int)($row['sort_order'] ?? 0),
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
        'preferredDateLabel' => (string)($row['preferred_date_label'] ?? ''),
        'preferredSlot' => (string)($row['preferred_slot'] ?? ''),
        'paymentMethod' => (string)($row['payment_method'] ?? 'pos_on_delivery'),
        'notes' => (string)($row['notes'] ?? ''),
        'items' => is_array($items) ? array_values($items) : [],
        'totalToman' => (int)$row['total_toman'],
        'status' => normalizeOrderStatus((string)($row['status'] ?? 'new')),
        'createdAt' => (string)($row['created_at'] ?? ''),
        'updatedAt' => (string)($row['updated_at'] ?? ''),
    ];
}

/**
 * Canonical origin. Prefers the configured `site_url` so that Host header
 * manipulation cannot poison canonical / Open Graph / sitemap URLs.
 */
function getRequestOrigin(?array $cfg = null): string
{
    $cfg = $cfg ?? loadAppConfig();
    $configured = trim((string)($cfg['site_url'] ?? ''));
    if ($configured !== '' && strpos($configured, 'http') === 0) {
        return rtrim($configured, '/');
    }
    $scheme = isHttpsRequest() ? 'https' : 'http';
    $host = trim((string)($_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? 'zigurat.shop'));
    $host = preg_replace('/[^a-zA-Z0-9.\-:]/', '', $host) ?? 'zigurat.shop';
    return $scheme . '://' . $host;
}

function clientIp(): string
{
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
    return substr($ip, 0, 64);
}

/**
 * Tiny file-based fixed-window limiter (works on shared hosting without APCu/Redis).
 * Returns true when the caller is still within the allowed budget.
 */
function rateLimitAllow(string $key, int $maxAttempts, int $windowSeconds): bool
{
    $dir = rtrim(sys_get_temp_dir(), '/') . '/zigurat-rl';
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }
    $file = $dir . '/' . sha1($key) . '.json';
    $now = time();

    $data = ['start' => $now, 'count' => 0];
    if (is_file($file)) {
        $raw = @file_get_contents($file);
        $decoded = $raw !== false ? json_decode($raw, true) : null;
        if (is_array($decoded) && isset($decoded['start'], $decoded['count'])) {
            $data = ['start' => (int)$decoded['start'], 'count' => (int)$decoded['count']];
        }
    }

    if ($now - $data['start'] >= $windowSeconds) {
        $data = ['start' => $now, 'count' => 0];
    }

    $data['count']++;
    @file_put_contents($file, json_encode($data), LOCK_EX);

    return $data['count'] <= $maxAttempts;
}

function rateLimitReset(string $key): void
{
    $dir = rtrim(sys_get_temp_dir(), '/') . '/zigurat-rl';
    $file = $dir . '/' . sha1($key) . '.json';
    if (is_file($file)) {
        @unlink($file);
    }
}

function clampText(mixed $value, int $maxLength, string $default = ''): string
{
    $text = trim((string)($value ?? ''));
    if ($text === '') {
        return $default;
    }
    if (function_exists('mb_substr')) {
        return mb_substr($text, 0, $maxLength, 'UTF-8');
    }
    return substr($text, 0, $maxLength);
}
