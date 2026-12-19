<?php
declare(strict_types=1);

define('NON_JSON_ENDPOINT', true);
require_once __DIR__ . '/bootstrap.php';

header('Content-Type: application/xml; charset=utf-8');

$cfg = loadAppConfig();
$siteId = normalizeSiteId((string)($cfg['site_id'] ?? ''), $cfg);
$origin = getRequestOrigin();

$urls = [
    $origin . '/',
    $origin . '/shop',
    $origin . '/price-list',
    $origin . '/services',
    $origin . '/catalog',
];

if (isDatabaseConfigured($cfg)) {
    try {
        $pdo = getDbConnection($cfg);
        $stmt = $pdo->prepare('SELECT slug FROM catalog_items WHERE site_id = ?');
        $stmt->execute([$siteId]);
        foreach ($stmt->fetchAll() as $row) {
            $urls[] = $origin . '/items/' . rawurlencode((string)$row['slug']);
        }
    } catch (Throwable $e) {
        // Ignore DB error in sitemap
    }
}

echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
echo "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
foreach ($urls as $url) {
    echo '  <url><loc>' . htmlspecialchars($url, ENT_XML1, 'UTF-8') . "</loc></url>\n";
}
echo "</urlset>\n";
