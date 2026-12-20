<?php
declare(strict_types=1);

define('NON_JSON_ENDPOINT', true);
require_once __DIR__ . '/bootstrap.php';

$cfg = loadAppConfig();
$siteId = normalizeSiteId((string)($cfg['site_id'] ?? ''), $cfg);
$slug = trim((string)($_GET['slug'] ?? ''));

$origin = getRequestOrigin($cfg);
$title = 'زیگورات شاپ | خدمات و اقلام باغ‌ویلا در زعفرانیه کرج';
$description = 'تامین تمام نیازهای اقامت در باغ‌ویلاهای شهرک زعفرانیه کرج؛ ارسال فوری کالاها و اعزام تیم خدمات ویلا.';
$image = $origin . '/images/og-cover.jpg';
$canonical = $origin . '/items/' . rawurlencode($slug);
$found = false;
$priceToman = 0;
$itemTitle = '';

if ($slug !== '' && isDatabaseConfigured($cfg)) {
    try {
        $pdo = getDbConnection($cfg);
        $stmt = $pdo->prepare('SELECT * FROM catalog_items WHERE site_id = ? AND slug = ? LIMIT 1');
        $stmt->execute([$siteId, $slug]);
        $row = $stmt->fetch();
        if ($row) {
            $found = true;
            $item = rowToCatalogItem($row);
            $itemTitle = $item['title'];
            $title = $item['title'] . ' | زیگورات شاپ';
            if ($item['subtitle'] !== '') {
                $description = $item['subtitle'];
            }
            $priceToman = (int)$item['priceToman'];
            if (!empty($item['images'][0])) {
                $img = (string)$item['images'][0];
                $image = strpos($img, 'http') === 0 ? $img : ($origin . $img);
            }
        }
    } catch (Throwable $e) {
        error_log('[zigurat-api] share: ' . $e->getMessage());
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
$html = preg_replace('/<meta\s+property="og:url"[^>]*>/i', '<meta property="og:url" content="' . $esc($canonical) . '" />', $html) ?? $html;
$html = preg_replace('/<meta\s+name="twitter:title"[^>]*>/i', '<meta name="twitter:title" content="' . $esc($title) . '" />', $html) ?? $html;
$html = preg_replace('/<meta\s+name="twitter:description"[^>]*>/i', '<meta name="twitter:description" content="' . $esc($description) . '" />', $html) ?? $html;
$html = preg_replace('/<meta\s+name="twitter:image"[^>]*>/i', '<meta name="twitter:image" content="' . $esc($image) . '" />', $html) ?? $html;
$html = preg_replace('/<link\s+rel="canonical"[^>]*>/i', '', $html) ?? $html;

$extraHead = '<link rel="canonical" href="' . $esc($canonical) . '" />';
if (!$found) {
    $extraHead .= '<meta name="robots" content="noindex, follow" />';
} elseif ($priceToman > 0) {
    $productLd = [
        '@context' => 'https://schema.org',
        '@type' => 'Product',
        'name' => $itemTitle,
        'description' => $description,
        'image' => $image,
        'brand' => ['@type' => 'Brand', 'name' => 'زیگورات شاپ'],
        'offers' => [
            '@type' => 'Offer',
            'url' => $canonical,
            'priceCurrency' => 'IRR',
            'price' => $priceToman * 10, // Toman -> Rial
            'availability' => 'https://schema.org/InStock',
        ],
    ];
    $extraHead .= '<script type="application/ld+json">' . json_encode($productLd, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . '</script>';
}
$html = str_replace('</head>', $extraHead . '</head>', $html);

header('Content-Type: text/html; charset=utf-8');
if (!$found) {
    http_response_code(404);
}
echo $html;
