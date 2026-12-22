import { AddToCart } from "@/features/cart/actions";
import { phone } from "@/shared/constants/brand";
import { RecordVisit } from "@/features/home/recent";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Breadcrumbs } from "@/features/catalog/breadcrumbs";
import { Zoom } from "@/features/catalog/zoom";
import { ArrowLeftRight } from "lucide-react";
import { Link } from "@/config/routing";
import { products, productPath } from "@/features/catalog/data";
import { ProductGrid } from "@/features/catalog/catalog";
import { Specifications } from "@/features/catalog/specifications";
import { SaveProduct } from "@/features/saved/favourites";
import { pages } from "@/shared/constants/brand";
import { localizedMetadata } from "@/shared/lib/metadata";
import type { Locale } from "@/shared/types/i18n";
import { Container, Typography, Section, Badge } from "@/shared/ui";

type Props = { params: Promise<{ locale: Locale; slug: string }> };
export function generateStaticParams() {
  return products.map(({ id }) => ({ slug: id }));
}
function getProduct(slug: string) {
  const item = products.find((product) => product.id === slug);
  if (!item) notFound();
  return item;
}
export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const item = getProduct(slug);
  const t = await getTranslations({ locale });
  return localizedMetadata(
    locale,
    productPath(item.id),
    t("metadata.product", { name: t(`catalog.${item.id}.name`) }),
    t(`catalog.${item.id}.pack`),
    item.image,
  );
}
export default async function ProductPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const item = getProduct(slug);
  const t = await getTranslations("catalog");
  const home = await getTranslations("home");
  const name = t(`${item.id}.name`);
  const related = products.filter(
    (p) => p.id !== item.id && p.category === item.category,
  );
  const suggestions = related.length
    ? related
    : products.filter((p) => p.category === "filters");
  return (
    <Container className="inner-page shop-page product-page">
      <RecordVisit id={item.id} />
      <Breadcrumbs product current={name} />
      <article className="product-detail">
        <Zoom key={item.id} item={item} />
        <div className="detail-panel">
          <Badge>{t(`categories.${item.category}`)}</Badge>
          <Typography as="h1">{t("title", { name })}</Typography>
          <p className="sample-note">
            {t("sampleNote")}{" "}
            <a href={`tel:${phone}`} dir="ltr">
              {phone}
            </a>
          </p>
          <Specifications item={item} />
          <div className="detail-actions">
            <AddToCart item={item} />
            <SaveProduct id={item.id} />
            {item.gallery && (
              <Link
                className="icon-button"
                aria-label={home("all")}
                title={home("all")}
                href={pages.collection}
              >
                <ArrowLeftRight />
              </Link>
            )}
          </div>
        </div>
      </article>

      <Section>
        <div className="store-title">
          <Typography>{t("other")}</Typography>
        </div>
        <ProductGrid items={suggestions} />
      </Section>
    </Container>
  );
}
