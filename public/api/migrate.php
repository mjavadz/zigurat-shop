<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$cfg = loadAppConfig();
requireAdminAuth($cfg);

if (!isDatabaseConfigured($cfg)) {
    jsonResponse(['ok' => false, 'error' => 'دیتابیس در api/config.php تنظیم نشده است.'], 503);
}

try {
    $pdo = getDbConnection($cfg);
    $applied = migrateDatabase($pdo);
    jsonResponse(['ok' => true, 'applied' => $applied, 'upToDate' => count($applied) === 0]);
} catch (Throwable $e) {
    error_log('[zigurat-api] migrate: ' . $e->getMessage());
    jsonResponse(['ok' => false, 'error' => 'به‌روزرسانی ساختار دیتابیس ناموفق بود.'], 500);
}
