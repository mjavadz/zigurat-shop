# زیگورات شاپ (`zigurat.shop`) — پلتفرم تامین اقلام و خدمات باغ‌ویلا در زعفرانیه کرج

وب‌سایت فارسی‌زبان فروشگاهی و کانسیرج باغ‌ویلا برای ساکنان و مهمانان شهرک زعفرانیه کرج، ساخته‌شده با React 19 + TypeScript + Tailwind CSS v4 و بک‌اند PHP + MySQL آماده نصب روی هاست سی‌پنل (cPanel).

## ۱. اجرای لوکال برای توسعه و بررسی

```bash
npm install
npm run dev
```

در محیط توسعه محلی، ۸ کالا و سرویس نمونه به‌صورت خودکار لود می‌شوند و سبد خرید و سفارش‌ها در `localStorage` ذخیره می‌شوند تا بدون نیاز به سرور PHP هم قابل تست باشند.

## ۲. ساخت پکیج و استقرار روی هاست سی‌پنل (`zigurat.shop`)

1. در سی‌پنل هاست، از بخش **MySQL Databases** یک دیتابیس و کاربر بسازید و دسترسی `All Privileges` بدهید.
2. در **phpMyAdmin**، فایل `cpanel-db/schema.sql` را داخل دیتابیس Import کنید.
3. دستور زیر را اجرا کنید تا فایل آماده آپلود ساخته شود:

```bash
npm run build:cpanel
```

4. فایل `zigurat-cpanel.zip` را در `public_html` دامنه `zigurat.shop` آپلود و Extract کنید (نمایش فایل‌های مخفی مثل `.htaccess` فعال باشد).
5. در File Manager فایل `public_html/api/config.example.php` را با نام `config.php` کپی و اطلاعات زیر را وارد کنید:
   - `db_name`, `db_user`, `db_pass`
   - `site_id` (`zigurat-zafaraniyeh`)
   - `admin_username`, `admin_password` (یا `admin_password_hash`) و `app_secret`
6. وارد آدرس `/admin` شوید و با یک کلیک ۸ کالا و سرویس نمونه اولیه را در دیتابیس ثبت کنید یا محصولات و تصاویر اختصاصی خود را اضافه نمایید.
