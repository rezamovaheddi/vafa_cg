import { StorefrontChrome } from "@/features/navigation/storefront-chrome";
import { cookies } from "next/headers";
import { AgeGate } from "@/features/age/age-gate";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/config/routing";
import { fonts } from "@/config/fonts";
import { Navbar } from "@/features/navigation/navbar";
import { Footer } from "@/widgets/footer";
import { MotionProvider } from "@/providers/motion";
import "@/shared/styles/globals.css";
const vercelHost =
  process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (vercelHost ? `https://${vercelHost}` : "http://localhost:3000"),
  ),
};
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}
export default async function Layout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const denied = (await cookies()).get("vafa_age")?.value === "no";
  return (
    <html
      data-scroll-behavior="smooth"
      lang={locale}
      dir={locale === "fa" ? "rtl" : "ltr"}
      className={fonts}
    >
      <body id="top">
        <NextIntlClientProvider>
          <AgeGate denied={denied}>
            {!denied && (
              <MotionProvider>
                <StorefrontChrome>
                  <Navbar />
                </StorefrontChrome>
                <main id="main" tabIndex={-1}>
                  {children}
                </main>
                <StorefrontChrome>
                  <Footer />
                </StorefrontChrome>
              </MotionProvider>
            )}
          </AgeGate>
        </NextIntlClientProvider>
        <noscript>
          <style>
            {
              ".reveal, .hero-copy > * {opacity:1!important;transform:none!important;clip-path:none!important}"
            }
          </style>
        </noscript>
      </body>
    </html>
  );
}
