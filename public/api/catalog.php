<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$cfg = loadAppConfig();
if (!isDatabaseConfigured($cfg)) {
    jsonResponse([
        'ok' => false,
        'dbReady' => false,
        'error' => 'دیتابیس در api/config.php هنوز تنظیم نشده است.',
    ], 503);
}

try {
    $pdo = getDbConnection($cfg);
} catch (Throwable $e) {
    jsonResponse([
        'ok' => false,
        'dbReady' => false,
        'error' => 'اتصال به دیتابیس برقرار نشد.',
    ], 500);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $siteId = normalizeSiteId((string)($_GET['siteId'] ?? ''), $cfg);
    $stmt = $pdo->prepare(
        'SELECT * FROM catalog_items WHERE site_id = ? ORDER BY featured DESC, created_at DESC'
    );
    $stmt->execute([$siteId]);
    $rows = $stmt->fetchAll();
    $items = array_map('rowToCatalogItem', $rows);

    jsonResponse([
        'ok' => true,
        'dbReady' => true,
        'items' => $items,
    ]);
}

if ($method === 'POST') {
    requireAdminAuth($cfg);
    $body = readJsonBody();
    $action = (string)($body['action'] ?? '');
    $siteId = normalizeSiteId((string)($body['siteId'] ?? ''), $cfg);

    if ($action === 'seed') {
        $items = $body['items'] ?? [];
        if (!is_array($items)) {
            jsonResponse(['ok' => false, 'error' => 'داده نمونه نامعتبر است.'], 400);
        }

        // Safely insert only missing initial items without overwriting or deleting existing products
        $checkStmt = $pdo->prepare('SELECT 1 FROM catalog_items WHERE site_id = ? AND (id = ? OR slug = ?) LIMIT 1');
        $insert = $pdo->prepare(
            'INSERT INTO catalog_items
             (id, site_id, slug, sku, kind, category, title, subtitle, unit_label, price_toman, delivery_estimate, featured, in_stock, is_demo, images_json, description, includes_json, zone_note)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );

        $inserted = 0;
        foreach ($items as $item) {
            if (!is_array($item) || empty($item['title'])) {
                continue;
            }
            $id = !empty($item['id']) ? (string)$item['id'] : ('zg-' . bin2hex(random_bytes(5)));
            $rawSlug = (string)($item['slug'] ?? $item['title']);
            $checkStmt->execute([$siteId, $id, $rawSlug]);
            if ($checkStmt->fetchColumn()) {
                continue;
            }
            $slug = buildUniqueSlug($pdo, $siteId, $rawSlug);
            $insert->execute([
                $id,
                $siteId,
                $slug,
                (string)($item['sku'] ?? ''),
                (string)($item['kind'] ?? 'product') === 'service' ? 'service' : 'product',
                (string)($item['category'] ?? 'bbq_fire'),
                (string)$item['title'],
                (string)($item['subtitle'] ?? ''),
                (string)($item['unitLabel'] ?? ''),
                max(0, (int)($item['priceToman'] ?? 0)),
                (string)($item['deliveryEstimate'] ?? ''),
                !empty($item['featured']) ? 1 : 0,
                isset($item['inStock']) ? ($item['inStock'] ? 1 : 0) : 1,
                1,
                json_encode(array_values((array)($item['images'] ?? [])), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                (string)($item['description'] ?? ''),
                json_encode(array_values((array)($item['includes'] ?? [])), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                (string)($item['zoneNote'] ?? ''),
            ]);
            $inserted++;
        }

        jsonResponse(['ok' => true, 'inserted' => $inserted]);
    }

    if ($action === 'create') {
        $item = $body['item'] ?? [];
        if (!is_array($item) || trim((string)($item['title'] ?? '')) === '') {
            jsonResponse(['ok' => false, 'error' => 'عنوان کالا یا سرویس الزامی است.'], 400);
        }

        $id = 'zg-' . bin2hex(random_bytes(6));
        $slug = buildUniqueSlug($pdo, $siteId, (string)($item['slug'] ?? $item['title']));
        $stmt = $pdo->prepare(
            'INSERT INTO catalog_items
             (id, site_id, slug, sku, kind, category, title, subtitle, unit_label, price_toman, delivery_estimate, featured, in_stock, is_demo, images_json, description, includes_json, zone_note)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $id,
            $siteId,
            $slug,
            trim((string)($item['sku'] ?? '')),
            (string)($item['kind'] ?? 'product') === 'service' ? 'service' : 'product',
            trim((string)($item['category'] ?? 'bbq_fire')),
            trim((string)$item['title']),
            trim((string)($item['subtitle'] ?? '')),
            trim((string)($item['unitLabel'] ?? '')),
            max(0, (int)($item['priceToman'] ?? 0)),
            trim((string)($item['deliveryEstimate'] ?? '')),
            !empty($item['featured']) ? 1 : 0,
            isset($item['inStock']) ? ($item['inStock'] ? 1 : 0) : 1,
            json_encode(array_values((array)($item['images'] ?? [])), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            trim((string)($item['description'] ?? '')),
            json_encode(array_values((array)($item['includes'] ?? [])), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            trim((string)($item['zoneNote'] ?? '')),
        ]);

        $fetch = $pdo->prepare('SELECT * FROM catalog_items WHERE id = ? AND site_id = ?');
        $fetch->execute([$id, $siteId]);
        $created = $fetch->fetch();

        jsonResponse(['ok' => true, 'item' => $created ? rowToCatalogItem($created) : null]);
    }

    if ($action === 'update') {
        $id = trim((string)($body['id'] ?? ''));
        $item = $body['item'] ?? [];
        if ($id === '' || !is_array($item)) {
            jsonResponse(['ok' => false, 'error' => 'شناسه آیتم نامعتبر است.'], 400);
        }

        $fetch = $pdo->prepare('SELECT * FROM catalog_items WHERE id = ? AND site_id = ?');
        $fetch->execute([$id, $siteId]);
        $existing = $fetch->fetch();
        if (!$existing) {
            jsonResponse(['ok' => false, 'error' => 'آیتم مورد نظر یافت نشد.'], 404);
        }

        $slug = buildUniqueSlug(
            $pdo,
            $siteId,
            (string)($item['slug'] ?? $existing['slug']),
            $id
        );

        $stmt = $pdo->prepare(
            'UPDATE catalog_items
             SET slug = ?, sku = ?, kind = ?, category = ?, title = ?, subtitle = ?, unit_label = ?, price_toman = ?, delivery_estimate = ?, featured = ?, in_stock = ?, images_json = ?, description = ?, includes_json = ?, zone_note = ?
             WHERE id = ? AND site_id = ?'
        );
        $stmt->execute([
            $slug,
            trim((string)($item['sku'] ?? $existing['sku'])),
            ((string)($item['kind'] ?? $existing['kind']) === 'service') ? 'service' : 'product',
            trim((string)($item['category'] ?? $existing['category'])),
            trim((string)($item['title'] ?? $existing['title'])),
            trim((string)($item['subtitle'] ?? $existing['subtitle'])),
            trim((string)($item['unitLabel'] ?? $existing['unit_label'])),
            max(0, (int)($item['priceToman'] ?? $existing['price_toman'])),
            trim((string)($item['deliveryEstimate'] ?? $existing['delivery_estimate'])),
            isset($item['featured']) ? ($item['featured'] ? 1 : 0) : (int)$existing['featured'],
            isset($item['inStock']) ? ($item['inStock'] ? 1 : 0) : (int)$existing['in_stock'],
            isset($item['images'])
                ? json_encode(array_values((array)$item['images']), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
                : (string)$existing['images_json'],
            trim((string)($item['description'] ?? $existing['description'])),
            isset($item['includes'])
                ? json_encode(array_values((array)$item['includes']), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
                : (string)$existing['includes_json'],
            trim((string)($item['zoneNote'] ?? $existing['zone_note'])),
            $id,
            $siteId,
        ]);

        $fetch->execute([$id, $siteId]);
        $updated = $fetch->fetch();
        jsonResponse(['ok' => true, 'item' => $updated ? rowToCatalogItem($updated) : null]);
    }

    if ($action === 'delete') {
        $id = trim((string)($body['id'] ?? ''));
        if ($id === '') {
            jsonResponse(['ok' => false, 'error' => 'شناسه آیتم نامعتبر است.'], 400);
        }
        $stmt = $pdo->prepare('DELETE FROM catalog_items WHERE id = ? AND site_id = ?');
        $stmt->execute([$id, $siteId]);
        jsonResponse(['ok' => true]);
    }

    jsonResponse(['ok' => false, 'error' => 'عملیات ناشناخته'], 400);
}

jsonResponse(['ok' => false, 'error' => 'Method not allowed'], 405);
