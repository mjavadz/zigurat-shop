<?php
declare(strict_types=1);

if (basename($_SERVER['PHP_SELF'] ?? '') === 'config.example.php') {
    http_response_code(403);
    exit('Forbidden');
}

/**
 * cPanel Database & Admin Configuration Template for zigurat.shop
 * ------------------------------------------------------------------
 * Copy/rename this file to `api/config.php` on your cPanel host and
 * fill in your MySQL database credentials + admin login settings.
 */
return [
    'db_host' => 'localhost',
    'db_port' => 3306,
    'db_name' => 'CHANGE_ME_DB_NAME',
    'db_user' => 'CHANGE_ME_DB_USER',
    'db_pass' => 'CHANGE_ME_DB_PASSWORD',

    // Must match siteConfig.siteId in src/config/site.ts
    'site_id' => 'zigurat-zafaraniyeh',

    // Admin login credentials for /admin
    'admin_username' => 'admin',
    // Set either plain password below OR a bcrypt hash via password_hash()
    'admin_password' => 'Zigurat@1405',
    'admin_password_hash' => '',

    // Random secret key used to sign HttpOnly login cookies
    'app_secret' => 'change-this-to-a-long-random-secret-string-for-zigurat-shop',
];
