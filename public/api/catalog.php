<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

const ALLOWED_CATEGORIES = [
    'supermarket_pantry', 'supermarket_dairy', 'supermarket_protein',
    'supermarket_beverages', 'supermarket_hygiene', 'home_appliances',
    'cafe_restaurant', 'bbq_fire', 'pool_spa', 'hospitality',
    'garden_care', 'housekeeping', 'maintenance_leisure',
];

function sanitizeCatalogItem(array $item): array
{
    $category = (string)($item['category'] ?? 'bbq_fire');
    if (!in_array($category, ALLOWED_CATEGORIES, true)) {
        $category = 'bbq_fire';
    }

    $images = array_values(array_filter(array_map(
        static fn($v): string => clampText($v, 500),
        array_slice((array)($item['images'] ?? []), 0, 12)
    ), static fn(string $v): bool => $v !== ''));

    $includes = array_values(array_filter(array_map(
        static fn($v): string => clampText($v, 160),
        array_slice((array)($item['includes'] ?? []), 0, 40)
    ), static fn(string $v): bool => $v !== ''));

    return [
        'slug' => clampText($item['slug'] ?? '', 160),
        'sku' => clampText($item['sku'] ?? '', 32),
        'kind' => ((string)($item['kind'] ?? 'product') === 'service') ? 'service' : 'product',
        'category' => $category,
        'title' => clampText($item['title'] ?? '', 255),
        'subtitle' => clampText($item['subtitle'] ?? '', 500),
        'unitLabel' => clampText($item['unitLabel'] ?? '', 160),
        'priceToman' => max(0, (int)($item['priceToman'] ?? 0)),
        'deliveryEstimate' => clampText($item['deliveryEstimate'] ?? '', 160),
        'featured' => !empty($item['featured']) ? 1 : 0,
        'sortOrder' => (int)($item['sortOrder'] ?? 0),
        'inStock' => isset($item['inStock']) ? ($item['inStock'] ? 1 : 0) : 1,
        'images' => $images,
        'description' => clampText($item['description'] ?? '', 20000),
        'includes' => $includes,
        'zoneNote' => clampText($item['zoneNote'] ?? '', 255),
    ];
}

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
    error_log('[zigurat-api] catalog db: ' . $e->getMessage());
    jsonResponse([
        'ok' => false,
        'dbReady' => false,
        'error' => 'اتصال به دیتابیس برقرار نشد.',
    ], 500);
}

$hasSortOrder = hasSortOrderColumn($pdo);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $siteId = normalizeSiteId((string)($_GET['siteId'] ?? ''), $cfg);
    $orderBy = $hasSortOrder
        ? 'ORDER BY featured DESC, sort_order ASC, created_at DESC'
        : 'ORDER BY featured DESC, created_at DESC';
    $stmt = $pdo->prepare("SELECT * FROM catalog_items WHERE site_id = ? {$orderBy}");
    $stmt->execute([$siteId]);
    $items = array_map('rowToCatalogItem', $stmt->fetchAll());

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

    try {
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
            foreach (array_slice($items, 0, 300) as $item) {
                if (!is_array($item) || trim((string)($item['title'] ?? '')) === '') {
                    continue;
                }
                $clean = sanitizeCatalogItem($item);
                $id = !empty($item['id']) ? clampText($item['id'], 64) : ('zg-' . bin2hex(random_bytes(5)));
                $rawSlug = $clean['slug'] !== '' ? $clean['slug'] : $clean['title'];
                $checkStmt->execute([$siteId, $id, $rawSlug]);
                if ($checkStmt->fetchColumn()) {
                    continue;
                }
                $slug = buildUniqueSlug($pdo, $siteId, $rawSlug);
                $insert->execute([
                    $id,
                    $siteId,
                    $slug,
                    $clean['sku'],
                    $clean['kind'],
                    $clean['category'],
                    $clean['title'],
                    $clean['subtitle'],
                    $clean['unitLabel'],
                    $clean['priceToman'],
                    $clean['deliveryEstimate'],
                    $clean['featured'],
                    $clean['inStock'],
                    1,
                    json_encode($clean['images'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    $clean['description'],
                    json_encode($clean['includes'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    $clean['zoneNote'],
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
            $clean = sanitizeCatalogItem($item);

            $id = 'zg-' . bin2hex(random_bytes(6));
            $slug = buildUniqueSlug($pdo, $siteId, $clean['slug'] !== '' ? $clean['slug'] : $clean['title']);
            $columns = 'id, site_id, slug, sku, kind, category, title, subtitle, unit_label, price_toman, delivery_estimate, featured, in_stock, is_demo, images_json, description, includes_json, zone_note';
            $placeholders = '?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?';
            $values = [
                $id, $siteId, $slug, $clean['sku'], $clean['kind'], $clean['category'], $clean['title'],
                $clean['subtitle'], $clean['unitLabel'], $clean['priceToman'], $clean['deliveryEstimate'],
                $clean['featured'], $clean['inStock'],
                json_encode($clean['images'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                $clean['description'],
                json_encode($clean['includes'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                $clean['zoneNote'],
            ];
            if ($hasSortOrder) {
                $columns .= ', sort_order';
                $placeholders .= ', ?';
                $values[] = $clean['sortOrder'];
            }
            $stmt = $pdo->prepare("INSERT INTO catalog_items ({$columns}) VALUES ({$placeholders})");
            $stmt->execute($values);

            $fetch = $pdo->prepare('SELECT * FROM catalog_items WHERE id = ? AND site_id = ?');
            $fetch->execute([$id, $siteId]);
            $created = $fetch->fetch();

            jsonResponse(['ok' => true, 'item' => $created ? rowToCatalogItem($created) : null]);
        }

        if ($action === 'update') {
            $id = clampText($body['id'] ?? '', 64);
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

            $merged = array_merge($existing, [
                'slug' => $item['slug'] ?? $existing['slug'],
                'sku' => $item['sku'] ?? $existing['sku'],
                'kind' => $item['kind'] ?? $existing['kind'],
                'category' => $item['category'] ?? $existing['category'],
                'title' => $item['title'] ?? $existing['title'],
                'subtitle' => $item['subtitle'] ?? $existing['subtitle'],
                'unitLabel' => $item['unitLabel'] ?? $existing['unit_label'],
                'priceToman' => $item['priceToman'] ?? $existing['price_toman'],
                'deliveryEstimate' => $item['deliveryEstimate'] ?? $existing['delivery_estimate'],
                'featured' => $item['featured'] ?? (bool)$existing['featured'],
                'inStock' => $item['inStock'] ?? (bool)$existing['in_stock'],
                'images' => $item['images'] ?? json_decode((string)$existing['images_json'], true) ?? [],
                'description' => $item['description'] ?? $existing['description'],
                'includes' => $item['includes'] ?? json_decode((string)$existing['includes_json'], true) ?? [],
                'zoneNote' => $item['zoneNote'] ?? $existing['zone_note'],
                'sortOrder' => $item['sortOrder'] ?? ($existing['sort_order'] ?? 0),
            ]);
            $clean = sanitizeCatalogItem($merged);

            $slug = buildUniqueSlug($pdo, $siteId, $clean['slug'] !== '' ? $clean['slug'] : $clean['title'], $id);

            $sql = 'UPDATE catalog_items
                    SET slug = ?, sku = ?, kind = ?, category = ?, title = ?, subtitle = ?, unit_label = ?, price_toman = ?, delivery_estimate = ?, featured = ?, in_stock = ?, images_json = ?, description = ?, includes_json = ?, zone_note = ?'
                    . ($hasSortOrder ? ', sort_order = ?' : '')
                    . ' WHERE id = ? AND site_id = ?';
            $params = [
                $slug, $clean['sku'], $clean['kind'], $clean['category'], $clean['title'], $clean['subtitle'],
                $clean['unitLabel'], $clean['priceToman'], $clean['deliveryEstimate'], $clean['featured'],
                $clean['inStock'],
                json_encode($clean['images'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                $clean['description'],
                json_encode($clean['includes'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                $clean['zoneNote'],
            ];
            if ($hasSortOrder) {
                $params[] = $clean['sortOrder'];
            }
            $params[] = $id;
            $params[] = $siteId;
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);

            $fetch->execute([$id, $siteId]);
            $updated = $fetch->fetch();
            jsonResponse(['ok' => true, 'item' => $updated ? rowToCatalogItem($updated) : null]);
        }

        if ($action === 'delete') {
            $id = clampText($body['id'] ?? '', 64);
            if ($id === '') {
                jsonResponse(['ok' => false, 'error' => 'شناسه آیتم نامعتبر است.'], 400);
            }
            $stmt = $pdo->prepare('DELETE FROM catalog_items WHERE id = ? AND site_id = ?');
            $stmt->execute([$id, $siteId]);
            jsonResponse(['ok' => true]);
        }

        if ($action === 'reorder') {
            if (!$hasSortOrder) {
                jsonResponse(['ok' => false, 'error' => 'ابتدا ساختار دیتابیس را به‌روزرسانی کنید.'], 409);
            }
            $ids = $body['ids'] ?? [];
            if (!is_array($ids) || count($ids) === 0) {
                jsonResponse(['ok' => false, 'error' => 'ترتیب جدید نامعتبر است.'], 400);
            }
            $update = $pdo->prepare('UPDATE catalog_items SET sort_order = ? WHERE id = ? AND site_id = ?');
            $pdo->beginTransaction();
            foreach (array_slice($ids, 0, 500) as $index => $id) {
                $update->execute([$index, clampText($id, 64), $siteId]);
            }
            $pdo->commit();
            jsonResponse(['ok' => true]);
        }

        jsonResponse(['ok' => false, 'error' => 'عملیات ناشناخته'], 400);
    } catch (PDOException $e) {
        error_log('[zigurat-api] catalog query: ' . $e->getMessage());
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        jsonResponse(['ok' => false, 'error' => 'خطا در ذخیره‌سازی داده‌ها. لطفاً دوباره تلاش کنید.'], 500);
    }
}

jsonResponse(['ok' => false, 'error' => 'Method not allowed'], 405);
