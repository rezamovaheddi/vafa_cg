import { AddToCart } from "@/features/cart/actions";
import { RecordVisit } from "@/features/home/recent";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Zoom } from "@/features/catalog/zoom";
import { ArrowLeftRight, ChevronLeft } from "lucide-react";
import { Link } from "@/config/routing";
import { products, productPath } from "@/features/catalog/data";
import { ProductGrid } from "@/features/catalog/catalog";
import { Specifications } from "@/features/catalog/specifications";
import { SaveProduct } from "@/features/saved/favourites";
import { pages, phone } from "@/shared/constants/brand";
import { localizedMetadata } from "@/shared/lib/metadata";
import type { Locale } from "@/shared/types/i18n";
import { Container, Typography, Section } from "@/shared/ui";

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
  const cart = await getTranslations("cart");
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
      <article className="product-detail" key={item.id}>
        <div className="detail-toolbar">
          <Link className="back-to-shop" href="/products">
            <ChevronLeft size={19} className="rtl:rotate-180" />
            {cart("browse")}
          </Link>
          <SaveProduct id={item.id} />
          {item.gallery && (
            <Link
              className="compare-product"
              aria-label={home("all")}
              title={home("all")}
              href={pages.collection}
            >
              <ArrowLeftRight size={20} strokeWidth={1.5} />
            </Link>
          )}
        </div>
        <Zoom item={item} />
        <Typography as="h1">{name}</Typography>
        <div className="detail-info">
          <Specifications item={item} />
          <p className="sample-note">
            {t("sampleNote")}{" "}
            <a href={`tel:${phone}`} dir="ltr">
              {phone}
            </a>
          </p>
        </div>
        <AddToCart item={item} withQuantity />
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
