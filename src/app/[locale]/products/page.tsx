import { getTranslations, setRequestLocale } from "next-intl/server";
import { Listing } from "@/features/catalog/listing";
import { Container } from "@/shared/ui";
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
    <Container className="shop-page catalog-page">
      <h1 className="sr-only">{t("shop.selection")}</h1>
      <Listing />
      <p className="sample-note">{t("catalog.sampleNote")}</p>
    </Container>
  );
}
