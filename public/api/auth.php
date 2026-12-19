<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$cfg = loadAppConfig();
$configExists = hasConfigFile();
$dbConfigured = isDatabaseConfigured($cfg);
$dbConnected = false;
$dbError = null;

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
        $rawMsg = $e->getMessage();
        $pass = (string)($cfg['db_pass'] ?? '');
        if ($pass !== '') {
            $rawMsg = str_replace($pass, '***', $rawMsg);
        }
        $dbError = 'خطای MySQL: ' . $rawMsg;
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
        jsonResponse([
            'ok' => false,
            'authenticated' => false,
            'error' => 'نام کاربری یا رمز عبور اشتباه است.',
        ], 401);
    }

    $secret = (string)($cfg['app_secret'] ?? '');
    $token = createAuthToken($username, $secret);
    setAuthCookie($token);

    jsonResponse([
        'ok' => true,
        'authenticated' => true,
        'username' => $username,
    ]);
}

jsonResponse(['ok' => false, 'error' => 'Method not allowed'], 405);
