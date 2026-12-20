<?php
declare(strict_types=1);

define('NON_JSON_ENDPOINT', true);
require_once __DIR__ . '/bootstrap.php';

header('Content-Type: application/xml; charset=utf-8');

$cfg = loadAppConfig();
$siteId = normalizeSiteId((string)($cfg['site_id'] ?? ''), $cfg);
$origin = getRequestOrigin($cfg);

// [path, changefreq, priority]
$pages = [
    ['/', 'daily', '1.0'],
    ['/shop', 'daily', '0.9'],
    ['/supermarket', 'weekly', '0.8'],
    ['/home-appliances', 'weekly', '0.7'],
    ['/cafe-restaurant', 'weekly', '0.7'],
    ['/bbq-villa', 'weekly', '0.7'],
    ['/services', 'weekly', '0.8'],
    ['/catalog', 'weekly', '0.7'],
    ['/price-list', 'weekly', '0.8'],
];

$entries = [];
foreach ($pages as [$path, $freq, $priority]) {
    $entries[] = ['loc' => $origin . $path, 'lastmod' => null, 'freq' => $freq, 'priority' => $priority];
}

if (isDatabaseConfigured($cfg)) {
    try {
        $pdo = getDbConnection($cfg);
        $stmt = $pdo->prepare('SELECT slug, updated_at FROM catalog_items WHERE site_id = ? ORDER BY featured DESC, created_at DESC');
        $stmt->execute([$siteId]);
        foreach ($stmt->fetchAll() as $row) {
            $entries[] = [
                'loc' => $origin . '/items/' . rawurlencode((string)$row['slug']),
                'lastmod' => !empty($row['updated_at']) ? date('Y-m-d', strtotime((string)$row['updated_at'])) : null,
                'freq' => 'weekly',
                'priority' => '0.6',
            ];
        }
    } catch (Throwable $e) {
        error_log('[zigurat-api] sitemap: ' . $e->getMessage());
    }
}

echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
echo "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
foreach ($entries as $entry) {
    echo "  <url>\n";
    echo '    <loc>' . htmlspecialchars($entry['loc'], ENT_XML1, 'UTF-8') . "</loc>\n";
    if ($entry['lastmod'] !== null) {
        echo '    <lastmod>' . $entry['lastmod'] . "</lastmod>\n";
    }
    echo '    <changefreq>' . $entry['freq'] . "</changefreq>\n";
    echo '    <priority>' . $entry['priority'] . "</priority>\n";
    echo "  </url>\n";
}
echo "</urlset>\n";
