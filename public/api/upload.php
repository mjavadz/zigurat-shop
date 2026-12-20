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
if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
    jsonResponse(['ok' => false, 'error' => 'فایل ارسال‌شده معتبر نیست.'], 400);
}

// Verify the real MIME type (not just the extension or the image header).
$mime = '';
if (function_exists('finfo_open')) {
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime = (string)finfo_file($finfo, $tmpPath);
    finfo_close($finfo);
}
$imageInfo = @getimagesize($tmpPath);
if ($imageInfo === false || $mime === '') {
    jsonResponse(['ok' => false, 'error' => 'فایل ارسال‌شده تصویر معتبر نیست.'], 400);
}

$mimeToExt = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
];
if (!isset($mimeToExt[$mime])) {
    jsonResponse(['ok' => false, 'error' => 'فرمت مجاز تصویر فقط JPG، PNG یا WebP است.'], 400);
}
if ((int)$imageInfo[0] > 8000 || (int)$imageInfo[1] > 8000) {
    jsonResponse(['ok' => false, 'error' => 'ابعاد تصویر بیش از حد مجاز است.'], 400);
}

$siteId = normalizeSiteId((string)($_POST['siteId'] ?? ''), $cfg);
$uploadsRoot = dirname(__DIR__) . '/uploads';
$targetDir = $uploadsRoot . '/' . $siteId;

if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true)) {
    jsonResponse(['ok' => false, 'error' => 'امکان ساخت پوشه uploads روی هاست وجود ندارد.'], 500);
}

// Always (re)write the uploads hardening files — cheap and keeps the folder safe.
$htaccessPath = $uploadsRoot . '/.htaccess';
@file_put_contents(
    $htaccessPath,
    "Options -Indexes -ExecCGI\n" .
    "<IfModule mod_php.c>\n  php_flag engine off\n</IfModule>\n" .
    "<FilesMatch \"\\.(php|phtml|php3|php4|php5|php7|php8|phar|pl|py|cgi|sh|shtml)$\">\n  Require all denied\n</FilesMatch>\n"
);
if (!file_exists($uploadsRoot . '/index.html')) {
    @file_put_contents($uploadsRoot . '/index.html', '');
}

$canReencode = function_exists('imagecreatefromstring') && function_exists('imagewebp');
$baseName = 'img-' . date('Ymd-His') . '-' . bin2hex(random_bytes(4));
$filename = $baseName . '.' . ($canReencode ? 'webp' : $mimeToExt[$mime]);
$destPath = $targetDir . '/' . $filename;

// Re-encode through GD when available: strips EXIF/embedded payloads and normalises pixels.
$reencoded = false;
if ($canReencode) {
    $raw = @file_get_contents($tmpPath);
    $img = $raw !== false ? @imagecreatefromstring($raw) : false;
    if ($img !== false) {
        $w = imagesx($img);
        $h = imagesy($img);
        $maxDim = 1920;
        if ($w > $maxDim || $h > $maxDim) {
            $scale = $maxDim / max($w, $h);
            $newW = (int)round($w * $scale);
            $newH = (int)round($h * $scale);
            $resized = imagecreatetruecolor($newW, $newH);
            imagecopyresampled($resized, $img, 0, 0, 0, 0, $newW, $newH, $w, $h);
            imagedestroy($img);
            $img = $resized;
        }
        $reencoded = (bool)imagewebp($img, $destPath, 82);
        imagedestroy($img);
    }
}

if (!$reencoded) {
    // GD missing or decode failed: keep the original bytes but with a matching extension.
    $filename = $baseName . '.' . $mimeToExt[$mime];
    $destPath = $targetDir . '/' . $filename;
    if (!@move_uploaded_file($tmpPath, $destPath)) {
        jsonResponse(['ok' => false, 'error' => 'ذخیره فایل تصویر روی هاست ناموفق بود.'], 500);
    }
}

jsonResponse([
    'ok' => true,
    'url' => '/uploads/' . $siteId . '/' . $filename,
]);
