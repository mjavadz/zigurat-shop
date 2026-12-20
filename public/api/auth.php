<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$cfg = loadAppConfig();
$configExists = hasConfigFile();
$dbConfigured = isDatabaseConfigured($cfg);
$dbConnected = false;
$dbError = null;
$pdo = null;

if (!$configExists) {
    $dbError = 'فایل api/config.php هنوز ساخته نشده است. فایل api/config.example.php را به api/config.php کپی کنید و مشخصات دیتابیس را وارد کنید.';
} elseif (!$dbConfigured) {
    $dbError = 'مقادیر CHANGE_ME در فایل api/config.php هنوز با نام دیتابیس و نام کاربری واقعی جایگزین نشده‌اند.';
} else {
    try {
        $pdo = getDbConnection($cfg);
        $pdo->query('SELECT 1');
        $dbConnected = true;
    } catch (Throwable $e) {
        // Never expose raw MySQL errors (hosts, usernames, table names) to visitors.
        error_log('[zigurat-api] db connect failed: ' . $e->getMessage());
        $dbError = 'اتصال به دیتابیس برقرار نشد. مشخصات فایل api/config.php را بررسی کنید.';
    }
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $adminUser = getAuthenticatedAdmin($cfg);
    jsonResponse([
        'ok' => true,
        'authenticated' => $adminUser !== null,
        'username' => $adminUser,
        'dbConfigured' => $dbConfigured,
        'dbConnected' => $dbConnected,
        'dbError' => $dbError,
    ]);
}

if ($method === 'POST') {
    $body = readJsonBody();
    $action = (string)($body['action'] ?? 'login');

    if ($action === 'logout') {
        clearAuthCookie();
        jsonResponse(['ok' => true, 'authenticated' => false]);
    }

    $username = trim((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');

    // Brute-force protection: 5 failed attempts per IP+username in 15 minutes.
    $limitKey = 'login|' . clientIp() . '|' . strtolower($username);
    if (!rateLimitAllow($limitKey, 5, 900)) {
        jsonResponse([
            'ok' => false,
            'authenticated' => false,
            'error' => 'تلاش‌های ناموفق بیش از حد مجاز. لطفاً ۱۵ دقیقه دیگر دوباره تلاش کنید.',
        ], 429);
    }

    $expectedUser = (string)($cfg['admin_username'] ?? 'admin');
    $expectedHash = (string)($cfg['admin_password_hash'] ?? '');
    $expectedPlain = (string)($cfg['admin_password'] ?? '');

    $validUser = hash_equals($expectedUser, $username);
    $validPass = false;

    if ($expectedHash !== '') {
        $validPass = password_verify($password, $expectedHash);
    } elseif ($expectedPlain !== '') {
        $validPass = hash_equals($expectedPlain, $password);
    }

    if (!$validUser || !$validPass) {
        error_log('[zigurat-api] failed admin login from ' . clientIp());
        jsonResponse([
            'ok' => false,
            'authenticated' => false,
            'error' => 'نام کاربری یا رمز عبور اشتباه است.',
        ], 401);
    }

    rateLimitReset($limitKey);

    $secret = (string)($cfg['app_secret'] ?? '');
    if ($secret === '' || strpos($secret, 'CHANGE_ME') !== false) {
        jsonResponse([
            'ok' => false,
            'authenticated' => false,
            'error' => 'مقدار app_secret در api/config.php هنوز تنظیم نشده است. یک رشته تصادفی طولانی قرار دهید.',
        ], 500);
    }

    // Keep the schema current right after a successful admin login (idempotent, cheap).
    if ($pdo instanceof PDO) {
        try {
            migrateDatabase($pdo);
        } catch (Throwable $e) {
            error_log('[zigurat-api] auto-migrate failed: ' . $e->getMessage());
        }
    }

    $token = createAuthToken($username, $secret);
    setAuthCookie($token);

    jsonResponse([
        'ok' => true,
        'authenticated' => true,
        'username' => $username,
    ]);
}

jsonResponse(['ok' => false, 'error' => 'Method not allowed'], 405);
