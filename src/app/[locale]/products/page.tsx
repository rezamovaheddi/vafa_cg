import { getTranslations, setRequestLocale } from "next-intl/server";
import { Listing } from "@/features/catalog/listing";
import { Breadcrumbs } from "@/features/catalog/breadcrumbs";
import { Container, Typography } from "@/shared/ui";
import { localizedMetadata } from "@/shared/lib/metadata";
import type { PageProps } from "@/shared/types/i18n";
export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "shop" });
  return localizedMetadata(locale, "/products", t("selection"), t("shopIntro"));
}
export default async function Products({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <Container className="inner-page shop-page">
      <Breadcrumbs current={t("shop.shop")} />
      <div className="shop-heading">
        <Typography as="h1">{t("shop.selection")}</Typography>
        <p className="copy">{t("catalog.sampleNote")}</p>
      </div>
      <Listing />
    </Container>
  );
}
