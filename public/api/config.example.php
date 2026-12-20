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
 *
 * Security notes:
 *  - Never leave CHANGE_ME values in place (the API refuses to run with them).
 *  - Use a bcrypt hash instead of a plaintext password:
 *      php -r "echo password_hash('YOUR_PASSWORD', PASSWORD_DEFAULT);"
 *  - Generate a long random `app_secret`, e.g.:
 *      php -r "echo bin2hex(random_bytes(32));"
 */
return [
    'db_host' => 'localhost',
    'db_port' => 3306,
    'db_name' => 'CHANGE_ME_DB_NAME',
    'db_user' => 'CHANGE_ME_DB_USER',
    'db_pass' => 'CHANGE_ME_DB_PASSWORD',

    // Canonical origin used for sitemap / canonical / Open Graph URLs.
    'site_url' => 'https://zigurat.shop',

    // Must match siteConfig.siteId in src/config/site.ts
    'site_id' => 'zigurat-zafaraniyeh',

    // Admin login credentials for /admin
    'admin_username' => 'admin',
    // Preferred: a bcrypt hash. Leave `admin_password` empty when a hash is set.
    'admin_password_hash' => '',
    'admin_password' => '',

    // Random secret key used to sign HttpOnly login cookies
    'app_secret' => 'CHANGE_ME_RANDOM_SECRET',
];
