# Vafa Cigar · وفا سیگار

The bilingual Vafa storefront uses Next.js, TypeScript and next-intl. It uses the supplied storefront photography and contact details. All displayed prices and the entire checkout are for demonstration.

## Local development

Use Node.js 22 LTS or 24 LTS and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open [Persian](http://localhost:3000/fa) or [English](http://localhost:3000/en). The root route respects the one-year `NEXT_LOCALE` cookie, then the browser language, with Persian as the fallback. The locale switcher retains the route, query string and fragment.

| Page              | Persian             | English             |
| ----------------- | ------------------- | ------------------- |
| Home              | `/fa`               | `/en`               |
| Product cards     | `/fa#catalog`       | `/en#catalog`       |
| Filterable shop   | `/fa/products`      | `/en/products`      |
| Product example   | `/fa/products/onyx` | `/en/products/onyx` |
| Shopping cart     | `/fa/cart`          | `/en/cart`          |
| Compare products  | `/fa/collection`    | `/en/collection`    |
| About and contact | `/fa/about`         | `/en/about`         |

## Verification and production

```sh
npm run check
npm run build
npx playwright install chromium
npm test
npm start
```

The check script runs Next route type generation, TypeScript, ESLint and Prettier. Use `npm run format` to apply formatting. Playwright starts the production build on port 3100. With an existing Chromium installation, skip the browser download and run `CHROMIUM_PATH=/usr/bin/chromium npm test` with the correct path for your machine.

The browser tests cover Persian and English pages, age confirmation, product galleries, category filters, search, favourites, cart persistence and checkout.

## Storefront data

- The catalog and sample prices in toman live in `src/features/catalog/data.ts`. The identifiers `ivory`, `onyx` and `garnet` preserve old links and cart keys for Sepid, Siah and Kahar.
- Add matching names and packaging details in `src/messages/fa.json` and `src/messages/en.json`. Product photos are in `public/images/tobacco`. The store contacts are in `src/shared/constants/brand.ts`.
- Shop URLs retain the category and sort order, for example `/fa/products?category=papers&sort=cheap`. Favourites and recent history use browser storage shared by both languages.

## Demo checkout

Open a product or quick view, add a product, and continue from the cart to delivery and review. Use fictitious data. Both languages use the Solar Hijri calendar. The form checks the recipient’s 18th birthday in Tehran time and accepts Persian, Arabic and Latin postal digits. These are client-side checks only.

Only product IDs and quantities persist under `vafa.cart`. The form and receipt live in React state and reset on reload or language change. Completing the simulation clears the cart. Product prices are in `src/features/catalog/data.ts` and sample shipping rates in `src/features/cart/checkout.tsx`, all in toman.

## Deployment

Vercel builds use `VERCEL_PROJECT_PRODUCTION_URL` with `VERCEL_URL` as a fallback. Set `NEXT_PUBLIC_SITE_URL` before building to override the canonical origin for a custom domain. The local default is `http://localhost:3000`. The metadata helper uses it for canonical, alternate-language and Open Graph URLs.

## راه‌اندازی فارسی

برای اجرا، با Node.js نسخهٔ ۲۲ یا ۲۴ ابتدا `npm ci` و سپس `npm run dev` را اجرا کنید. نسخهٔ فارسی در مسیر `/fa` و محصولات در `/fa#catalog` قرار دارد. برای بررسی کد، ساخت نسخهٔ نهایی و تست مرورگر، مراحل بخش Verification and production را دنبال کنید.

هر محصول صفحهٔ مستقلی مثل `/fa/products/onyx` دارد. علاقه‌مندی‌ها در مرورگر ذخیره می‌شوند. قیمت‌ها و هزینهٔ ارسال نمونه‌اند. از صفحهٔ محصول، کالا را به سبد اضافه کنید و مراحل خرید را با اطلاعات ساختگی تا رسید آزمایشی ادامه دهید. سفارش یا پرداخت واقعی انجام نمی‌شود.

## پنل‌های تمرینی وفا

`/account` پنل مشتری و کاتالوگ کتاب‌ها را باز می‌کند. مسیر `/admin` پنل مدیر و
فروشنده است. کاتالوگ کتاب و حساب‌های پنل در PostgreSQL نگهداری می‌شوند و مستقل از
کاتالوگ و خرید نمایشی مسیرهای `/fa` و `/en` هستند.

```sh
cp .env.example .env
docker compose up --build --wait
```

با مقادیر توسعه در `.env.example`، حساب `admin` با رمز `admin` در اولین
راه‌اندازی API ساخته می‌شود. Seeder حساب موجود را بازنویسی نمی‌کند. برای
تمرین نقش فروشنده، یک کاربر در `/account` ثبت‌نام و نقش او را از بخش کاربران
مدیر تغییر دهید. کالاهای ثبت‌شده پس از انتشار در کتاب‌فروشی پنل مشتری قابل
مشاهده‌اند. برای ثبت سفارش، ابتدا یک آدرس ایجاد کنید؛ مدیر می‌تواند با وارد
کردن مرجع عملیات، پرداخت تمرینی یا بازپرداخت را ثبت کند. دادهٔ فروش و گزارش
از سفارش‌های ذخیره‌شده خوانده می‌شود.

وقتی فقط زیرساخت و API را در Compose اجرا می‌کنید، فرانت‌اند را با `npm run dev`
در پورت ۳۰۰۰ اجرا کنید. Next به‌صورت پیش‌فرض به `127.0.0.1:8090` وصل می‌شود.
`VAFA_API_URL` نشانی داخلی جایگزین را تعیین می‌کند. منشأ دقیق مرورگر را در
`APP_ORIGINS` قرار دهید. API روی پورت ۸۰۹۰ میزبان فقط به loopback متصل می‌شود.

- `/health/live` زنده بودن API و `/health/ready` آمادگی PostgreSQL، Redis و RabbitMQ را نشان می‌دهد.
- Migration افزایشی هنگام شروع API زیر قفل PostgreSQL اجرا می‌شود. برای حفظ داده‌ها از `docker compose down -v` استفاده نکنید.
- Redis برای محدودسازی ورود و برای کش ۱۵ ثانیه‌ای کاتالوگ، دسته‌بندی، سبد، خلاصهٔ حساب و تحلیل فروش استفاده می‌شود. نسخهٔ کلیدهای کش در همان تراکنش داده تغییر می‌کند تا بعد از وصل‌شدن Redis، مقدار قدیمی دوباره نمایش داده نشود. RabbitMQ از Outbox تراکنشی تغذیه می‌شود.
- در production، `APP_ENV=production`، HTTPS، `APP_ORIGINS` و گذرواژه‌ها و کلید JWT مستقل را تنظیم کنید. در صورت استفاده از Seeder مدیر، رمز حداقل ۱۶ بایت لازم است. Compose پیش‌فرض برای توسعه طراحی شده است.

تست‌های زیر فقط روی دیتابیس تمرینی اجرا شوند. تست اتصال، کاربران و سفارش‌های واقعی آزمایشی ایجاد می‌کند.

```sh
npm run check
npm run build
(cd backend && go test ./... && go vet ./...)
python3 scripts/check-panels.py
PANEL_TEST_URL=http://localhost:3000 CHROMIUM_PATH=/usr/bin/chromium npm test
```

برای سنجش قطع سرویس‌ها، در Compose تمرینی `PANEL_TEST_OUTAGES=1 python3 scripts/check-panels.py` را اجرا کنید. این تست Redis و RabbitMQ همان محیط را موقتاً متوقف و دوباره راه‌اندازی می‌کند.

قرارداد API در [OpenAPI](docs/panels.openapi.yaml) آمده است. مدیر می‌تواند کوپن
درصدی با سقف مصرف بسازد. کوپن در همان تراکنش سفارش اعمال می‌شود. از عملیات
«گونه جدید» برای ثبت نسخه‌های دارای SKU، قیمت و موجودی جداگانه استفاده کنید.
فاکتور قابل چاپ بعد از ثبت پرداخت در جزئیات سفارش نمایش داده می‌شود. فاکتور
قابل چاپ برای این فروشگاه تمرینی است و شمارهٔ مالیاتی صادر نمی‌کند.

برای بازیابی رمز، `APP_PUBLIC_URL` را برابر یکی از مقادیر `APP_ORIGINS` بگذارید
و `SMTP_ADDR` (با پورت)، `SMTP_FROM` و در صورت نیاز `SMTP_USERNAME` و
`SMTP_PASSWORD` را تنظیم کنید. SMTP در production به STARTTLS نیاز دارد.
`SMTP_ALLOW_PLAIN=true` فقط برای صندوق تست در شبکهٔ محلی توسعه است.
برای سنجش ارسال، `PANEL_TEST_MAILPIT_URL` را به API یک Mailpit آزمایشی وصل کنید.

برای درگاه، `ZARINPAL_MERCHANT_ID` محیط و `ZARINPAL_MODE=sandbox` را تنظیم
کنید. مقدار `live` درگاه عملیاتی را فعال می‌کند. مسیر callback از
`APP_PUBLIC_URL` ساخته می‌شود و بک‌اند مبلغ ذخیره‌شده را مستقیماً با درگاه
تأیید می‌کند. بازپرداخت و تطبیق تراکنش‌های معلق برون‌سیستمی انجام می‌شود.
