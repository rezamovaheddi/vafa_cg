import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Showcase } from "@/features/home/showcase";
import { FieldGuide } from "@/features/home/field-guide";
import { ProductStrip } from "@/features/home/product-strip";
import { RecentlyViewed } from "@/features/home/recent";
import { products } from "@/features/catalog/data";
import { Favourites } from "@/features/saved/favourites";
import { Mark } from "@/shared/components/mark";
import { ArrowLeftRight } from "lucide-react";
import { Hero } from "@/features/home/hero";
import { Catalog } from "@/features/catalog/catalog";
import { Reveal } from "@/shared/components/reveal";
import { Container, Section, Badge, Typography, ButtonLink } from "@/shared/ui";
import { pageMetadata } from "@/shared/lib/metadata";
import type { PageProps } from "@/shared/types/i18n";
export async function generateMetadata({ params }: PageProps) {
  return pageMetadata((await params).locale, "home");
}
export default async function Home({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("home");
  const store = await getTranslations("store");
  const collection = await getTranslations("collection");
  return (
    <>
      <Hero />
      <Showcase />
      <FieldGuide />
      <Container>
        <Section id="catalog">
          <Catalog />
        </Section>
      </Container>
      <Container>
        <section className="compare-panel">
          <div>
            <Badge>
              <ArrowLeftRight size={18} />
              {t("all")}
            </Badge>
            <Typography>{store("compare")}</Typography>
            <p className="copy">{collection("description")}</p>
          </div>
          <ProductStrip items={products} />
          <ButtonLink href="/collection">{t("all")}</ButtonLink>
        </section>
      </Container>
      <section className="leaf-story" id="leaf">
        <div className="leaf-photo">
          <Image
            src="/images/tobacco/craft.webp"
            fill
            sizes="(max-width:767px) 100vw, 50vw"
            alt=""
            className="object-cover object-[77%_center]"
          />
        </div>
        <div className="leaf-copy">
          <Reveal>
            <Badge>{t("heritage")}</Badge>
            <Typography className="my-5">{t("story")}</Typography>
            <p className="copy mb-9">{t("detail")}</p>
            <ButtonLink href="/about">{t("about")}</ButtonLink>
          </Reveal>
        </div>
      </section>
      <RecentlyViewed />
      <Container>
        <section className="shelf-banner">
          <div>
            <Typography>{store("shelf")}</Typography>
            <p>{store("shelfInfo")}</p>
            <Favourites banner />
          </div>
          <Mark />
        </section>
      </Container>
    </>
  );
}
