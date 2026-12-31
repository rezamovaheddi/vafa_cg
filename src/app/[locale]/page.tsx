import { getTranslations, setRequestLocale } from "next-intl/server";
import { HomeLogin } from "@/features/panels/home-login";
import { Hero } from "@/features/home/hero";
import { Catalog } from "@/features/catalog/catalog";
import { RecentlyViewed } from "@/features/home/recent";
import { Container } from "@/shared/ui";
import { phone, whatsapp } from "@/shared/constants/brand";
import { pageMetadata } from "@/shared/lib/metadata";
import type { PageProps } from "@/shared/types/i18n";
export async function generateMetadata({ params }: PageProps) {
  return pageMetadata((await params).locale, "home");
}
export default async function Home({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("about");
  return (
    <>
      <Hero />
      <Container className="shop-shell">
        <Catalog />
        <RecentlyViewed />
      </Container>
      <section className="home-login-wrap" aria-label="ورود به حساب"><HomeLogin /></section>
      <section className="farm-cta" id="contact">
        <h2>{t("contact")}</h2>
        <a dir="ltr" href={`tel:${phone}`}>
          {t("phone")}
        </a>
        <a href={whatsapp} target="_blank" rel="noopener noreferrer">
          {t("chat")}
        </a>
      </section>
    </>
  );
}
