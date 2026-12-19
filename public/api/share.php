<?php
declare(strict_types=1);

define('NON_JSON_ENDPOINT', true);
require_once __DIR__ . '/bootstrap.php';

$cfg = loadAppConfig();
$siteId = normalizeSiteId((string)($cfg['site_id'] ?? ''), $cfg);
$slug = trim((string)($_GET['slug'] ?? ''));

$origin = getRequestOrigin();
$title = 'زیگورات شاپ | خدمات و اقلام باغ‌ویلا در زعفرانیه کرج';
$description = 'تامین تمام نیازهای اقامت در باغ‌ویلاهای شهرک زعفرانیه کرج؛ ارسال فوری کالاها و اعزام تیم خدمات ویلا.';
$image = $origin . '/images/hero-villa-lifestyle.jpg';
$canonical = $origin . '/items/' . rawurlencode($slug);

if ($slug !== '' && isDatabaseConfigured($cfg)) {
    try {
        $pdo = getDbConnection($cfg);
        $stmt = $pdo->prepare('SELECT * FROM catalog_items WHERE site_id = ? AND slug = ? LIMIT 1');
        $stmt->execute([$siteId, $slug]);
        $row = $stmt->fetch();
        if ($row) {
            $item = rowToCatalogItem($row);
            $title = $item['title'] . ' | زیگورات شاپ';
            if ($item['subtitle'] !== '') {
                $description = $item['subtitle'];
            }
            if (!empty($item['images'][0])) {
                $img = $item['images'][0];
                $image = strpos($img, 'http') === 0 ? $img : ($origin . $img);
            }
        }
    } catch (Throwable $e) {
        // Fallback to default meta tags
    }
}

$indexPath = dirname(__DIR__) . '/index.html';
$html = file_exists($indexPath) ? (string)file_get_contents($indexPath) : '<!doctype html><html lang="fa" dir="rtl"><head><title></title></head><body><div id="root"></div></body></html>';

$esc = fn(string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_HTML5, 'UTF-8');

$html = preg_replace('/<title>.*?<\/title>/is', '<title>' . $esc($title) . '</title>', $html) ?? $html;
$html = preg_replace('/<meta\s+name="description"[^>]*>/i', '<meta name="description" content="' . $esc($description) . '" />', $html) ?? $html;
$html = preg_replace('/<meta\s+property="og:title"[^>]*>/i', '<meta property="og:title" content="' . $esc($title) . '" />', $html) ?? $html;
$html = preg_replace('/<meta\s+property="og:description"[^>]*>/i', '<meta property="og:description" content="' . $esc($description) . '" />', $html) ?? $html;
$html = preg_replace('/<meta\s+property="og:image"[^>]*>/i', '<meta property="og:image" content="' . $esc($image) . '" />', $html) ?? $html;
$html = str_replace('</head>', '<link rel="canonical" href="' . $esc($canonical) . '" /></head>', $html);

header('Content-Type: text/html; charset=utf-8');
echo $html;
