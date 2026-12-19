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
    jsonResponse(['ok' => false, 'error' => 'خطا در اتصال به دیتابیس.'], 500);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    requireAdminAuth($cfg);
    $siteId = normalizeSiteId((string)($_GET['siteId'] ?? ''), $cfg);
    $stmt = $pdo->prepare('SELECT * FROM orders WHERE site_id = ? ORDER BY created_at DESC LIMIT 200');
    $stmt->execute([$siteId]);
    $orders = array_map('rowToOrderRecord', $stmt->fetchAll());
    jsonResponse(['ok' => true, 'orders' => $orders]);
}

if ($method === 'POST') {
    $body = readJsonBody();
    $action = (string)($body['action'] ?? 'submit');
    $siteId = normalizeSiteId((string)($body['siteId'] ?? ''), $cfg);

    if ($action === 'submit') {
        $order = $body['order'] ?? [];
        if (!is_array($order)) {
            jsonResponse(['ok' => false, 'error' => 'اطلاعات سفارش نامعتبر است.'], 400);
        }

        $name = trim((string)($order['customerName'] ?? ''));
        $phone = trim((string)($order['customerPhone'] ?? ''));
        $zone = trim((string)($order['zafaraniehZone'] ?? ''));
        $address = trim((string)($order['villaAddress'] ?? ''));
        $items = $order['items'] ?? [];

        if ($name === '' || $phone === '' || $address === '' || !is_array($items) || count($items) === 0) {
            jsonResponse(['ok' => false, 'error' => 'لطفاً نام، شماره تماس، آدرس ویلا و اقلام سفارش را کامل کنید.'], 400);
        }

        $id = 'ord-' . bin2hex(random_bytes(6));
        $orderCode = 'ZG-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));

        $stmt = $pdo->prepare(
            'INSERT INTO orders
             (id, site_id, order_code, customer_name, customer_phone, zafaranieh_zone, villa_address, preferred_date_label, preferred_slot, payment_method, notes, items_json, total_toman, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $id,
            $siteId,
            $orderCode,
            $name,
            $phone,
            $zone,
            $address,
            trim((string)($order['preferredDateLabel'] ?? '')),
            trim((string)($order['preferredSlot'] ?? '')),
            trim((string)($order['paymentMethod'] ?? 'pos_on_delivery')),
            trim((string)($order['notes'] ?? '')),
            json_encode(array_values($items), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            max(0, (int)($order['totalToman'] ?? 0)),
            'new',
        ]);

        $fetch = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
        $fetch->execute([$id]);
        $created = $fetch->fetch();

        jsonResponse(['ok' => true, 'order' => $created ? rowToOrderRecord($created) : null]);
    }

    if ($action === 'update_status') {
        requireAdminAuth($cfg);
        $id = trim((string)($body['id'] ?? ''));
        $status = normalizeOrderStatus((string)($body['status'] ?? 'new'));
        if ($id === '') {
            jsonResponse(['ok' => false, 'error' => 'شناسه سفارش نامعتبر است.'], 400);
        }
        $stmt = $pdo->prepare('UPDATE orders SET status = ? WHERE id = ? AND site_id = ?');
        $stmt->execute([$status, $id, $siteId]);
        jsonResponse(['ok' => true, 'status' => $status]);
    }

    jsonResponse(['ok' => false, 'error' => 'عملیات نامعتبر'], 400);
}

jsonResponse(['ok' => false, 'error' => 'Method not allowed'], 405);
