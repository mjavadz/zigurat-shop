<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$cfg = loadAppConfig();
if (!isDatabaseConfigured($cfg)) {
    jsonResponse([
        'ok' => false,
        'error' => 'دیتابیس در api/config.php تنظیم نشده است.',
    ], 503);
}

try {
    $pdo = getDbConnection($cfg);
} catch (Throwable $e) {
    error_log('[zigurat-api] orders db: ' . $e->getMessage());
    jsonResponse(['ok' => false, 'error' => 'خطا در اتصال به دیتابیس.'], 500);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    requireAdminAuth($cfg);
    $siteId = normalizeSiteId((string)($_GET['siteId'] ?? ''), $cfg);
    $status = trim((string)($_GET['status'] ?? ''));
    $search = clampText($_GET['q'] ?? '', 80);
    $limit = max(1, min(200, (int)($_GET['limit'] ?? 50)));
    $offset = max(0, (int)($_GET['offset'] ?? 0));

    $where = ['site_id = ?'];
    $params = [$siteId];

    if (in_array($status, ['new', 'confirmed', 'in_progress', 'completed', 'cancelled'], true)) {
        $where[] = 'status = ?';
        $params[] = $status;
    }
    if ($search !== '') {
        $where[] = '(order_code LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)';
        $like = '%' . $search . '%';
        array_push($params, $like, $like, $like);
    }

    $whereSql = implode(' AND ', $where);

    $countStmt = $pdo->prepare("SELECT COUNT(*) FROM orders WHERE {$whereSql}");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    // $whereSql is built only from fixed literals; $limit/$offset are clamped ints above.
    $stmt = $pdo->prepare(
        'SELECT * FROM orders WHERE ' . $whereSql
        . ' ORDER BY created_at DESC LIMIT ' . (int)$limit . ' OFFSET ' . (int)$offset
    );
    $stmt->execute($params);
    $orders = array_map('rowToOrderRecord', $stmt->fetchAll());

    // Status buckets for the admin filter chips (always for the whole site, not the filtered subset).
    $bucketsStmt = $pdo->prepare('SELECT status, COUNT(*) AS c FROM orders WHERE site_id = ? GROUP BY status');
    $bucketsStmt->execute([$siteId]);
    $statusCounts = [];
    foreach ($bucketsStmt->fetchAll() as $row) {
        $statusCounts[(string)$row['status']] = (int)$row['c'];
    }

    jsonResponse([
        'ok' => true,
        'orders' => $orders,
        'total' => $total,
        'limit' => $limit,
        'offset' => $offset,
        'statusCounts' => $statusCounts,
    ]);
}

if ($method === 'POST') {
    $body = readJsonBody();
    $action = (string)($body['action'] ?? 'submit');
    $siteId = normalizeSiteId((string)($body['siteId'] ?? ''), $cfg);

    if ($action === 'submit') {
        // Simple spam guard: at most 8 order submissions per IP per 10 minutes.
        if (!rateLimitAllow('order|' . clientIp(), 8, 600)) {
            jsonResponse(['ok' => false, 'error' => 'تعداد درخواست‌ها زیاد است. لطفاً کمی بعد دوباره تلاش کنید.'], 429);
        }

        // Honeypot: bots fill every field they see.
        if (trim((string)($body['website'] ?? '')) !== '') {
            jsonResponse(['ok' => false, 'error' => 'درخواست نامعتبر است.'], 400);
        }

        $order = $body['order'] ?? [];
        if (!is_array($order)) {
            jsonResponse(['ok' => false, 'error' => 'اطلاعات سفارش نامعتبر است.'], 400);
        }

        $name = clampText($order['customerName'] ?? '', 160);
        $phone = clampText($order['customerPhone'] ?? '', 24);
        $zone = clampText($order['zafaraniehZone'] ?? '', 160);
        $address = clampText($order['villaAddress'] ?? '', 600);
        $notes = clampText($order['notes'] ?? '', 1200);
        $rawItems = $order['items'] ?? [];

        if ($name === '' || $phone === '' || $address === '' || !is_array($rawItems) || count($rawItems) === 0) {
            jsonResponse(['ok' => false, 'error' => 'لطفاً نام، شماره تماس، آدرس ویلا و اقلام سفارش را کامل کنید.'], 400);
        }
        if (!preg_match('/^[0-9+\-\s()]{7,24}$/', $phone)) {
            jsonResponse(['ok' => false, 'error' => 'شماره تماس معتبر نیست.'], 400);
        }

        // Recompute prices from the catalog so a tampered client payload cannot change the total.
        $priceStmt = $pdo->prepare('SELECT id, title, price_toman FROM catalog_items WHERE site_id = ? AND id = ?');
        $items = [];
        $total = 0;
        foreach (array_slice($rawItems, 0, 50) as $raw) {
            if (!is_array($raw)) {
                continue;
            }
            $itemId = clampText($raw['itemId'] ?? '', 64);
            $title = clampText($raw['title'] ?? '', 255);
            $qty = max(1, min(99, (int)($raw['quantity'] ?? 1)));
            $clientPrice = max(0, (int)($raw['unitPriceToman'] ?? 0));
            if ($itemId === '') {
                continue;
            }

            $price = $clientPrice;
            $priceStmt->execute([$siteId, $itemId]);
            $catalogRow = $priceStmt->fetch();
            if ($catalogRow) {
                $catalogPrice = (int)$catalogRow['price_toman'];
                $price = $catalogPrice > 0 ? $catalogPrice : 0;
                if ($title === '') {
                    $title = (string)$catalogRow['title'];
                }
            }

            $items[] = [
                'itemId' => $itemId,
                'title' => $title,
                'quantity' => $qty,
                'unitPriceToman' => $price,
            ];
            $total += $price * $qty;
        }

        if (count($items) === 0) {
            jsonResponse(['ok' => false, 'error' => 'اقلام سفارش نامعتبر است.'], 400);
        }

        $id = 'ord-' . bin2hex(random_bytes(6));
        $orderCode = 'ZG-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));

        $stmt = $pdo->prepare(
            'INSERT INTO orders
             (id, site_id, order_code, customer_name, customer_phone, zafaranieh_zone, villa_address, preferred_date_label, preferred_slot, payment_method, notes, items_json, total_toman, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );

        // Retry a couple of times in the (rare) case of an order_code collision.
        for ($attempt = 0; $attempt < 3; $attempt++) {
            try {
                $stmt->execute([
                    $id,
                    $siteId,
                    $orderCode,
                    $name,
                    $phone,
                    $zone,
                    $address,
                    clampText($order['preferredDateLabel'] ?? '', 160),
                    clampText($order['preferredSlot'] ?? '', 160),
                    clampText($order['paymentMethod'] ?? 'pos_on_delivery', 32, 'pos_on_delivery'),
                    $notes,
                    json_encode($items, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    $total,
                    'new',
                ]);
                break;
            } catch (PDOException $e) {
                if ($attempt === 2) {
                    throw $e;
                }
                $orderCode = 'ZG-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));
            }
        }

        $fetch = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
        $fetch->execute([$id]);
        $created = $fetch->fetch();

        jsonResponse(['ok' => true, 'order' => $created ? rowToOrderRecord($created) : null]);
    }

    if ($action === 'update_status') {
        requireAdminAuth($cfg);
        $id = clampText($body['id'] ?? '', 64);
        $status = normalizeOrderStatus((string)($body['status'] ?? 'new'));
        if ($id === '') {
            jsonResponse(['ok' => false, 'error' => 'شناسه سفارش نامعتبر است.'], 400);
        }
        $stmt = $pdo->prepare('UPDATE orders SET status = ? WHERE id = ? AND site_id = ?');
        $stmt->execute([$status, $id, $siteId]);
        if ($stmt->rowCount() === 0) {
            jsonResponse(['ok' => false, 'error' => 'سفارش مورد نظر یافت نشد.'], 404);
        }
        jsonResponse(['ok' => true, 'status' => $status]);
    }

    jsonResponse(['ok' => false, 'error' => 'عملیات نامعتبر'], 400);
}

jsonResponse(['ok' => false, 'error' => 'Method not allowed'], 405);
