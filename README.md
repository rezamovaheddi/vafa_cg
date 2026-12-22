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
