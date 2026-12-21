import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Link } from "@/config/routing";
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
  return (
    <>
      <Hero />
      <Container>
        <Section id="catalog">
          <Reveal>
            <div id="introduction" className="range-heading">
              <div>
                <Typography>{t("title")}</Typography>
                <p className="copy mt-3">{t("description")}</p>
              </div>
              <Link href="/collection" className="compare-link label">
                {t("all")}
                <ArrowRight size={19} className="rtl:rotate-180" />
              </Link>
            </div>
          </Reveal>
          <Catalog />
        </Section>
      </Container>
      <section className="leaf-story">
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
    </>
  );
}
