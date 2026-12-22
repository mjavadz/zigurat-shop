<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$cfg = loadAppConfig();
requireAdminAuth($cfg);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    jsonResponse(['ok' => false, 'error' => 'Method not allowed'], 405);
}

if (empty($_FILES['file']) || !is_array($_FILES['file'])) {
    jsonResponse(['ok' => false, 'error' => 'فایل ارسال نشد. اگر حجم تصویر بالاست، فایل کوچک‌تری انتخاب کنید.'], 400);
}

$file = $_FILES['file'];
$uploadError = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
if ($uploadError !== UPLOAD_ERR_OK) {
    $errorMap = [
        UPLOAD_ERR_INI_SIZE => 'حجم تصویر بیشتر از سقف مجاز سرور (upload_max_filesize) است.',
        UPLOAD_ERR_FORM_SIZE => 'حجم تصویر بیشتر از حد مجاز فرم است.',
        UPLOAD_ERR_PARTIAL => 'آپلود فایل ناقص انجام شد؛ دوباره تلاش کنید.',
        UPLOAD_ERR_NO_FILE => 'هیچ فایلی انتخاب نشده است.',
        UPLOAD_ERR_NO_TMP_DIR => 'پوشه موقت سرور برای آپلود در دسترس نیست.',
        UPLOAD_ERR_CANT_WRITE => 'خطای نوشتن فایل روی دیسک هاست.',
        UPLOAD_ERR_EXTENSION => 'آپلود توسط یکی از افزونه‌های PHP مسدود شد.',
    ];
    jsonResponse([
        'ok' => false,
        'error' => $errorMap[$uploadError] ?? 'خطا در آپلود فایل روی سرور.',
    ], 400);
}

$maxImageBytes = 8 * 1024 * 1024;
if ((int)($file['size'] ?? 0) > $maxImageBytes) {
    jsonResponse(['ok' => false, 'error' => 'حجم تصویر نباید بیشتر از ۸ مگابایت باشد.'], 400);
}

$tmpPath = (string)($file['tmp_name'] ?? '');
if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
    jsonResponse(['ok' => false, 'error' => 'فایل ارسال‌شده معتبر نیست.'], 400);
}

// Detect real MIME type safely with fallbacks for shared cPanel hosts where finfo may be disabled.
$mime = '';
$imageInfo = @getimagesize($tmpPath);
if (function_exists('finfo_open')) {
    $finfo = @finfo_open(FILEINFO_MIME_TYPE);
    if ($finfo !== false) {
        $detected = @finfo_file($finfo, $tmpPath);
        if (is_string($detected) && $detected !== '') {
            $mime = $detected;
        }
        finfo_close($finfo);
    }
}
if ($mime === '' && is_array($imageInfo) && !empty($imageInfo['mime'])) {
    $mime = (string)$imageInfo['mime'];
}
if ($mime === '' && function_exists('exif_imagetype')) {
    $typeCode = @exif_imagetype($tmpPath);
    if ($typeCode !== false) {
        $mime = (string)image_type_to_mime_type($typeCode);
    }
}

$mimeToExt = [
    'image/jpeg' => 'jpg',
    'image/pjpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
];

if ($mime === '' || !isset($mimeToExt[$mime])) {
    jsonResponse(['ok' => false, 'error' => 'فرمت مجاز تصویر فقط JPG، PNG یا WebP است.'], 400);
}

if (is_array($imageInfo) && ((int)$imageInfo[0] > 8000 || (int)$imageInfo[1] > 8000)) {
    jsonResponse(['ok' => false, 'error' => 'ابعاد تصویر بیش از حد مجاز است.'], 400);
}

$siteId = normalizeSiteId((string)($_POST['siteId'] ?? ''), $cfg);
$uploadsRoot = dirname(__DIR__) . '/uploads';
$targetDir = $uploadsRoot . '/' . $siteId;

if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true)) {
    error_log('[zigurat-api] upload mkdir failed: ' . $targetDir);
    jsonResponse(['ok' => false, 'error' => 'امکان ساخت پوشه uploads روی هاست وجود ندارد. دسترسی پوشه اصلی را بررسی کنید.'], 500);
}

// Harden uploads folder without using directives that trigger HTTP 500 on strict cPanel/LiteSpeed configs.
$htaccessPath = $uploadsRoot . '/.htaccess';
if (!file_exists($htaccessPath)) {
    @file_put_contents(
        $htaccessPath,
        "<IfModule mod_php.c>\n  php_flag engine off\n</IfModule>\n" .
        "<FilesMatch \"\\.(php|phtml|php3|php4|php5|php7|php8|phar|pl|py|cgi|sh|shtml)$\">\n" .
        "  <IfModule mod_authz_core.c>\n    Require all denied\n  </IfModule>\n" .
        "  <IfModule !mod_authz_core.c>\n    Order allow,deny\n    Deny from all\n  </IfModule>\n" .
        "</FilesMatch>\n"
    );
}
if (!file_exists($uploadsRoot . '/index.html')) {
    @file_put_contents($uploadsRoot . '/index.html', '');
}

$canReencode = function_exists('imagecreatefromstring') && function_exists('imagewebp');
$baseName = 'img-' . date('Ymd-His') . '-' . bin2hex(random_bytes(4));
$filename = $baseName . '.' . $mimeToExt[$mime];
$destPath = $targetDir . '/' . $filename;

// Optionally re-encode to WebP via GD when supported; fall back cleanly to original bytes on any failure.
$reencoded = false;
if ($canReencode) {
    try {
        $raw = @file_get_contents($tmpPath);
        $img = $raw !== false ? @imagecreatefromstring($raw) : false;
        if ($img !== false) {
            $w = imagesx($img);
            $h = imagesy($img);
            $maxDim = 1600;
            if ($w > $maxDim || $h > $maxDim) {
                $scale = $maxDim / max($w, $h);
                $newW = (int)round($w * $scale);
                $newH = (int)round($h * $scale);
                $resized = imagecreatetruecolor($newW, $newH);
                if ($resized !== false) {
                    imagecopyresampled($resized, $img, 0, 0, 0, 0, $newW, $newH, $w, $h);
                    imagedestroy($img);
                    $img = $resized;
                }
            }
            $webpName = $baseName . '.webp';
            $webpPath = $targetDir . '/' . $webpName;
            if (@imagewebp($img, $webpPath, 82)) {
                $filename = $webpName;
                $destPath = $webpPath;
                $reencoded = true;
            }
            imagedestroy($img);
        }
    } catch (Throwable $e) {
        error_log('[zigurat-api] upload reencode failed: ' . $e->getMessage());
        $reencoded = false;
    }
}

if (!$reencoded) {
    $filename = $baseName . '.' . $mimeToExt[$mime];
    $destPath = $targetDir . '/' . $filename;
    if (!@move_uploaded_file($tmpPath, $destPath)) {
        error_log('[zigurat-api] move_uploaded_file failed: ' . $destPath);
        jsonResponse(['ok' => false, 'error' => 'ذخیره فایل تصویر روی هاست ناموفق بود.'], 500);
    }
}

jsonResponse([
    'ok' => true,
    'url' => '/uploads/' . $siteId . '/' . $filename,
]);
