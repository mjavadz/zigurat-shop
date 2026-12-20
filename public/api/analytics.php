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
    error_log('[zigurat-api] analytics db: ' . $e->getMessage());
    jsonResponse(['ok' => false, 'error' => 'DB error'], 500);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') {
    $body = readJsonBody();
    $siteId = normalizeSiteId((string)($body['siteId'] ?? ''), $cfg);
    $targetId = clampText($body['targetId'] ?? 'global', 64, 'global');
    $event = (string)($body['event'] ?? 'view');

    $columns = [
        'view' => 'views_count',
        'cart_add' => 'cart_adds',
        'phone_click' => 'phone_clicks',
        'whatsapp_click' => 'whatsapp_clicks',
    ];
    if (!isset($columns[$event])) {
        $event = 'view';
    }
    $col = $columns[$event];

    // De-duplicate bursts from the same visitor (1 event per target per 20 seconds)
    if (!rateLimitAllow('ana|' . clientIp() . '|' . $targetId . '|' . $event, 1, 20)) {
        jsonResponse(['ok' => true, 'deduped' => true]);
    }

    $today = date('Y-m-d');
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
    $days = max(1, min(90, (int)($_GET['days'] ?? 14)));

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
         LIMIT 10"
    );
    $topStmt->execute([$siteId]);
    $topItems = array_map(
        fn($r) => ['targetId' => (string)$r['targetId'], 'views' => (int)$r['views']],
        $topStmt->fetchAll()
    );

    // Daily series for the admin chart (fills missing days with zeros).
    $seriesStmt = $pdo->prepare(
        'SELECT stat_date, SUM(views_count) AS views, SUM(cart_adds) AS cartAdds
         FROM analytics_daily
         WHERE site_id = ? AND stat_date >= (CURDATE() - INTERVAL ? DAY)
         GROUP BY stat_date ORDER BY stat_date ASC'
    );
    $seriesStmt->execute([$siteId, $days - 1]);
    $byDate = [];
    foreach ($seriesStmt->fetchAll() as $row) {
        $byDate[(string)$row['stat_date']] = [
            'views' => (int)$row['views'],
            'cartAdds' => (int)$row['cartAdds'],
        ];
    }

    $daily = [];
    for ($i = $days - 1; $i >= 0; $i--) {
        $date = date('Y-m-d', strtotime("-{$i} day"));
        $daily[] = [
            'date' => $date,
            'views' => $byDate[$date]['views'] ?? 0,
            'cartAdds' => $byDate[$date]['cartAdds'] ?? 0,
        ];
    }

    jsonResponse([
        'ok' => true,
        'summary' => [
            'totalViews' => (int)($totals['totalViews'] ?? 0),
            'totalCartAdds' => (int)($totals['totalCartAdds'] ?? 0),
            'totalPhoneClicks' => (int)($totals['totalPhoneClicks'] ?? 0),
            'totalWhatsappClicks' => (int)($totals['totalWhatsappClicks'] ?? 0),
            'topItems' => $topItems,
            'daily' => $daily,
        ],
    ]);
}

jsonResponse(['ok' => false, 'error' => 'Method not allowed'], 405);
