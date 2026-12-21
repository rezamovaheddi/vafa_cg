# Vafa Cigar · وفا سیگار

Phase 01 is a bilingual, informational brand site built with Next.js App Router, React, strict TypeScript, Tailwind CSS, Motion, next-intl and Lucide. Pages are statically generated. There are no API credentials, database services, purchasing flows or backend processes to configure.

## Local development

Use Node.js 22 LTS or 24 LTS and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open [Persian](http://localhost:3000/fa) or [English](http://localhost:3000/en). The root route respects the one-year `NEXT_LOCALE` cookie, then the browser language, with Persian as the fallback. The locale switcher retains the route, query string and fragment.

| Page                       | Persian          | English          |
| -------------------------- | ---------------- | ---------------- |
| Home                       | `/fa`            | `/en`            |
| Catalog and detail dialogs | `/fa#catalog`    | `/en#catalog`    |
| Collection                 | `/fa/collection` | `/en/collection` |
| About and contact          | `/fa/about`      | `/en/about`      |

## Verification and production

```sh
npm run check
npm run build
npx playwright install chromium
npm test
npm start
```

The check script runs Next route type generation, TypeScript, ESLint and Prettier. Use `npm run format` to apply formatting. Playwright starts the production build on port 3100. With an existing Chromium installation, skip the browser download and run `CHROMIUM_PATH=/usr/bin/chromium npm test` with the correct path for your machine.

Tests cover dictionary keys, locale and direction, page layout from 320 to 2560 pixels, loaded images, product framing, keyboard interaction, mobile and desktop navigation, locale persistence, motion and reduced motion. The suite also checks for HTTP errors, browser exceptions and console errors.

## Project map

- `src/app/[locale]` contains route layouts, metadata and server-rendered pages. The template handles page entrance transitions.
- `src/features` groups home, catalog, collection, navigation and localization. The catalog data and specification list are shared by the home dialog and collection.
- `src/entities/cigar.ts` defines the record shape. The catalog uses local fixtures in `src/features/catalog/data.ts`.
- `src/config` and `src/proxy.ts` configure fonts, routing, request locale and next-intl middleware. Add matching keys to `src/messages/fa.json` and `src/messages/en.json`.
- `src/shared` contains UI primitives, hooks, type declarations, metadata helpers and design tokens. Adjust Tailwind theme colors, breakpoints, spacing and type scales in `styles/tokens.css`. Motion transitions live in `constants/motion.ts`.
- `src/providers` sets up Motion with reduced-motion support. Hero controls, dialogs and navigation use client components. The remaining page content can render on the server.
- `src/widgets` contains the global footer. Local variable fonts in `public/fonts` come from Fontsource and include their SIL Open Font Licenses. Generated concept artwork is served from `public/images`. The paper grain is an SVG texture.

## Before public release

The brand narrative, editions, dimensions and tasting notes are illustrative. Replace the sample content in both dictionaries and the catalog fixtures with approved information. The address `hello@vafacigar.example` is intentionally non-deliverable. Set the actual contact address in `src/shared/constants/brand.ts`. Review the generated imagery and the tobacco notice with the brand owner.

Vercel builds use `VERCEL_PROJECT_PRODUCTION_URL` with `VERCEL_URL` as a fallback. Set `NEXT_PUBLIC_SITE_URL` before building to override the canonical origin for a custom domain. The local default is `http://localhost:3000`. The metadata helper uses it for canonical, alternate-language and Open Graph URLs.

## راه‌اندازی فارسی

برای اجرا، با Node.js نسخهٔ ۲۲ یا ۲۴ ابتدا `npm ci` و سپس `npm run dev` را اجرا کنید. نسخهٔ فارسی در مسیر `/fa` و کاتالوگ در `/fa#catalog` قرار دارد. برای بررسی کد، ساخت نسخهٔ نهایی و تست مرورگر، مراحل بخش Verification and production را دنبال کنید.

پیش از انتشار عمومی، تاریخچه، مشخصات نمونهٔ محصولات، تصاویر، ایمیل تماس و دامنهٔ اصلی را بررسی و جایگزین کنید. این فاز تنها شامل رابط کاربری و کاتالوگ اطلاعاتی است.
