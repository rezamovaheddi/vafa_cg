import { RecordVisit } from "@/features/home/recent";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/config/routing";
import { products, productPath } from "@/features/catalog/data";
import { Catalog } from "@/features/catalog/catalog";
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
  return (
    <Container className="inner-page product-page">
      <RecordVisit id={item.id} />
      <Link
        className="inline-flex items-center gap-3 text-gold py-6"
        href={pages.catalog}
      >
        <ArrowLeft size={18} className="rtl:rotate-180" />
        {t("back")}
      </Link>
      <article className="product-detail">
        <div className="product-photo">
          <Image
            src={item.image}
            alt={t("image", { name })}
            width={696}
            height={696}
            sizes="(max-width:767px) 90vw, 46vw"
            preload
          />
          {item.sample && <span className="sample">{t("sample")}</span>}
        </div>
        <div className="detail-panel">
          <Badge>{t(`${item.id}.cut`)}</Badge>
          <Typography as="h1" className="my-3">
            {t("title", { name })}
          </Typography>
          <p className="copy mb-6">{t(`${item.id}.detail`)}</p>
          <Specifications item={item} />
          <div className="flex flex-wrap items-center gap-6 mt-6">
            <SaveProduct full id={item.id} />
            <Link
              className="text-gold underline underline-offset-8"
              href={pages.collection}
            >
              {home("all")}
            </Link>
          </div>
          {item.sample && <p className="sample-note">{t("sampleNote")}</p>}
        </div>
      </article>
      <Section>
        <div className="store-title">
          <Typography>{t("other")}</Typography>
        </div>
        <Catalog exclude={item.id} />
      </Section>
    </Container>
  );
}
