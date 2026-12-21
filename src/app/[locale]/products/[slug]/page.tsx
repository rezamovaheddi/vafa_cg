import { AddToCart } from "@/features/account/add-to-cart";
import { DetailSections } from "@/features/catalog/detail-sections";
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
    t(`catalog.${item.id}.detail`),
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
  const shop = await getTranslations("shop");
  const more = await getTranslations();
  const sections = [
    { id: "overview", title: shop("overview"), body: t(`${item.id}.detail`) },
    {
      id: "design",
      title: shop("packaging"),
      body: t(`${item.id}.pack`) + ". " + more("about.identityText"),
    },
    {
      id: "cut",
      title: shop("cutGuide"),
      body: products
        .map((p) => t(`${p.id}.name`) + " · " + t(`${p.id}.cut`))
        .join(" / "),
    },
    {
      id: "notice",
      title: shop("notice"),
      body: more("footer.notice") + " " + t("sampleNote"),
    },
  ];
  return (
    <Container className="inner-page shop-page product-page">
      <RecordVisit id={item.id} />
      <Breadcrumbs product current={name} />
      <article className="product-detail">
        <Zoom item={item} />
        <div className="detail-panel">
          <Badge>{t(`${item.id}.cut`)}</Badge>
          <Typography as="h1">{t("title", { name })}</Typography>
          <p className="copy">{t(`${item.id}.leaf`)}</p>
          {item.sample && <p className="sample-note">{t("sampleNote")}</p>}
          <Specifications item={item} />
          <div className="detail-actions flex-wrap">
            <AddToCart id={item.id} />
            <SaveProduct full id={item.id} />
            <Link
              className="icon-button"
              aria-label={home("all")}
              title={home("all")}
              href={pages.collection}
            >
              <ArrowLeftRight />
            </Link>
          </div>
        </div>
      </article>
      <DetailSections sections={sections} />
      <Section>
        <div className="store-title">
          <Typography>{t("other")}</Typography>
        </div>
        <ProductGrid items={products.filter((p) => p.id !== item.id)} />
      </Section>
    </Container>
  );
}
