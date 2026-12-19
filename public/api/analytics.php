<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$cfg = loadAppConfig();
if (!isDatabaseConfigured($cfg)) {
    jsonResponse(['ok' => false, 'error' => 'DB not configured'], 503);
}

try {
    $pdo = getDbConnection($cfg);
} catch (Throwable $e) {
    jsonResponse(['ok' => false, 'error' => 'DB error'], 500);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') {
    $body = readJsonBody();
    $siteId = normalizeSiteId((string)($body['siteId'] ?? ''), $cfg);
    $targetId = substr(trim((string)($body['targetId'] ?? 'global')), 0, 64) ?: 'global';
    $event = (string)($body['event'] ?? 'view');
    $today = date('Y-m-d');

    $col = match ($event) {
        'cart_add' => 'cart_adds',
        'phone_click' => 'phone_clicks',
        'whatsapp_click' => 'whatsapp_clicks',
        default => 'views_count',
    };

    $sql = "INSERT INTO analytics_daily (site_id, target_id, stat_date, {$col})
            VALUES (?, ?, ?, 1)
            ON DUPLICATE KEY UPDATE {$col} = {$col} + 1";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$siteId, $targetId, $today]);
    jsonResponse(['ok' => true]);
}

if ($method === 'GET') {
    requireAdminAuth($cfg);
    $siteId = normalizeSiteId((string)($_GET['siteId'] ?? ''), $cfg);

    $totalsStmt = $pdo->prepare(
        'SELECT COALESCE(SUM(views_count), 0) AS totalViews,
                COALESCE(SUM(cart_adds), 0) AS totalCartAdds,
                COALESCE(SUM(phone_clicks), 0) AS totalPhoneClicks,
                COALESCE(SUM(whatsapp_clicks), 0) AS totalWhatsappClicks
         FROM analytics_daily WHERE site_id = ?'
    );
    $totalsStmt->execute([$siteId]);
    $totals = $totalsStmt->fetch() ?: [];

    $topStmt = $pdo->prepare(
        "SELECT target_id AS targetId, SUM(views_count) AS views
         FROM analytics_daily
         WHERE site_id = ? AND target_id != 'global'
         GROUP BY target_id
         ORDER BY views DESC
         LIMIT 8"
    );
    $topStmt->execute([$siteId]);
    $topItems = array_map(
        fn($r) => ['targetId' => (string)$r['targetId'], 'views' => (int)$r['views']],
        $topStmt->fetchAll()
    );

    jsonResponse([
        'ok' => true,
        'summary' => [
            'totalViews' => (int)($totals['totalViews'] ?? 0),
            'totalCartAdds' => (int)($totals['totalCartAdds'] ?? 0),
            'totalPhoneClicks' => (int)($totals['totalPhoneClicks'] ?? 0),
            'totalWhatsappClicks' => (int)($totals['totalWhatsappClicks'] ?? 0),
            'topItems' => $topItems,
        ],
    ]);
}

jsonResponse(['ok' => false, 'error' => 'Method not allowed'], 405);
