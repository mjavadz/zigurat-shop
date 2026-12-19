<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$cfg = loadAppConfig();
requireAdminAuth($cfg);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    jsonResponse(['ok' => false, 'error' => 'Method not allowed'], 405);
}

if (empty($_FILES['file']) || !is_array($_FILES['file'])) {
    jsonResponse(['ok' => false, 'error' => 'فایل ارسال نشد.'], 400);
}

$file = $_FILES['file'];
if ((int)($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    jsonResponse(['ok' => false, 'error' => 'خطا در آپلود فایل روی سرور.'], 400);
}

$maxImageBytes = 8 * 1024 * 1024;
if ((int)($file['size'] ?? 0) > $maxImageBytes) {
    jsonResponse(['ok' => false, 'error' => 'حجم تصویر نباید بیشتر از ۸ مگابایت باشد.'], 400);
}

$tmpPath = (string)($file['tmp_name'] ?? '');
$imageInfo = @getimagesize($tmpPath);
if ($imageInfo === false) {
    jsonResponse(['ok' => false, 'error' => 'فایل ارسال‌شده تصویر معتبر نیست.'], 400);
}

$mimeToExt = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
];
$mime = (string)($imageInfo['mime'] ?? '');
if (!isset($mimeToExt[$mime])) {
    jsonResponse(['ok' => false, 'error' => 'فرمت مجاز تصویر فقط JPG، PNG یا WebP است.'], 400);
}

$siteId = normalizeSiteId((string)($_POST['siteId'] ?? ''), $cfg);
$uploadsRoot = dirname(__DIR__) . '/uploads';
$targetDir = $uploadsRoot . '/' . $siteId;

if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true)) {
    jsonResponse(['ok' => false, 'error' => 'امکان ساخت پوشه uploads روی هاست وجود ندارد.'], 500);
}

$htaccessPath = $uploadsRoot . '/.htaccess';
if (!file_exists($htaccessPath)) {
    @file_put_contents(
        $htaccessPath,
        "<FilesMatch \"\\.(php|phtml|php3|php4|php5|phar|pl|py|cgi)$\">\n  Require all denied\n</FilesMatch>\n"
    );
}

$filename = 'img-' . date('Ymd-His') . '-' . bin2hex(random_bytes(4)) . '.' . $mimeToExt[$mime];
$destPath = $targetDir . '/' . $filename;

if (!@move_uploaded_file($tmpPath, $destPath)) {
    jsonResponse(['ok' => false, 'error' => 'ذخیره فایل تصویر روی هاست ناموفق بود.'], 500);
}

jsonResponse([
    'ok' => true,
    'url' => '/uploads/' . $siteId . '/' . $filename,
]);
