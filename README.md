# Vafa Cigar · وفا سیگار

Phase 01 is a bilingual storefront for a sample range of loose tobacco built with Next.js App Router, React, strict TypeScript, Tailwind CSS, Motion, next-intl and Lucide. Pages are statically generated. Checkout runs as a local simulation without credentials, database access or a payment gateway.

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

Tests cover shop filters, sort order, deep links, image zoom, expandable product sections, mobile shortcuts, recent history, storefront search, cut filters, quick views, product routes, comparison links, saved items after reload, dictionary keys, locale and direction, page layout from 320 to 2560 pixels, loaded images, product framing, keyboard interaction, mobile and desktop navigation, locale persistence, animated smoke, glass navigation and reduced motion. The suite also checks for HTTP errors, browser exceptions and console errors.

## Project map

- `src/app/[locale]` contains route layouts, metadata and server-rendered pages. The template handles page entrance transitions.
- `src/features` groups home, catalog, collection, saved products, navigation and localization. The header searches local names, leaf varieties and cuts. The home catalog filters by cut and opens a quick view from the cards or the featured Onyx photo. Favourites use browser storage shared by both languages. If storage is unavailable, the list stays in memory until a full reload.
- `src/features/home` contains the hero and recently viewed products. Product pages store the most recent blend IDs in the browser under `vafa.recent`. Clearing recent history leaves favourites intact. The history shelf stays hidden when storage is unavailable.
- `src/features/catalog` renders the home and shop grids from the same blends. The shop stores cut, leaf and sort choices in the URL so visitors can share filtered results or return with the browser back button. For example, `/fa/products?leaf=virginia&sort=coarse` lists the Virginia blends starting with the coarser cut.
- `src/entities/product.ts` defines the record shape. The catalog uses local fixtures in `src/features/catalog/data.ts`.
- `src/config` and `src/proxy.ts` configure fonts, routing, request locale and next-intl middleware. Add matching keys to `src/messages/fa.json` and `src/messages/en.json`.
- `src/shared` contains UI primitives, hooks, type declarations, metadata helpers and design tokens. Adjust Tailwind theme colors, breakpoints, spacing and type scales in `styles/tokens.css`. Motion transitions live in `constants/motion.ts`.
- `src/providers` sets up Motion with reduced-motion support. The hero smoke uses a canvas capped at 24 fps and pauses offscreen, in hidden tabs and for reduced motion. The remaining page content can render on the server.
- `src/widgets` contains the global footer. Local variable fonts in `public/fonts` come from Fontsource and include their SIL Open Font Licenses. Generated concept artwork is served from `public/images/tobacco`. The paper grain is an SVG texture.

## Demo checkout

Open a product or quick view, add a tin, and continue from the cart to delivery and review. Use fictitious data. Both languages use the Solar Hijri calendar. The form checks the recipient’s 18th birthday in Tehran time and accepts Persian, Arabic and Latin postal digits. These are client-side checks only.

Only product IDs and quantities persist under `vafa.cart`. The form and receipt live in React state and reset on reload or language change. Completing the simulation clears the cart. Product prices are in `src/features/catalog/data.ts` and sample shipping rates in `src/features/cart/checkout.tsx`, all in toman.

## Before public release

Ivory, Onyx and Garnet are placeholder tins. Leaf types, cuts, weights and brand history are illustrative. Replace the images, catalog fixtures and both dictionaries with approved content. Keep `sample: true` for unconfirmed products. All prices, delivery estimates and rates are examples. There is no stock tracking, real ordering or payment processing. The address `hello@vafacigar.example` is intentionally non-deliverable. Set the actual contact address in `src/shared/constants/brand.ts`. Review the generated imagery and the tobacco notice with the brand owner.

Vercel builds use `VERCEL_PROJECT_PRODUCTION_URL` with `VERCEL_URL` as a fallback. Set `NEXT_PUBLIC_SITE_URL` before building to override the canonical origin for a custom domain. The local default is `http://localhost:3000`. The metadata helper uses it for canonical, alternate-language and Open Graph URLs.

## راه‌اندازی فارسی

برای اجرا، با Node.js نسخهٔ ۲۲ یا ۲۴ ابتدا `npm ci` و سپس `npm run dev` را اجرا کنید. نسخهٔ فارسی در مسیر `/fa` و محصولات در `/fa#catalog` قرار دارد. برای بررسی کد، ساخت نسخهٔ نهایی و تست مرورگر، مراحل بخش Verification and production را دنبال کنید.

پیش از انتشار عمومی، تاریخچه، مشخصات نمونهٔ محصولات، تصاویر، ایمیل تماس و دامنهٔ اصلی را بررسی و جایگزین کنید. هر محصول صفحهٔ مستقلی مثل `/fa/products/onyx` دارد. علاقه‌مندی‌ها در مرورگر ذخیره می‌شوند. قیمت‌ها و هزینهٔ ارسال نمونه‌اند. از صفحهٔ محصول، کالا را به سبد اضافه کنید و مراحل خرید را با اطلاعات ساختگی تا رسید آزمایشی ادامه دهید. سفارش یا پرداخت واقعی انجام نمی‌شود.
