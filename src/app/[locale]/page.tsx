import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Hero } from "@/features/home/hero";
import { Catalog } from "@/features/catalog/catalog";
import { Reveal } from "@/shared/components/reveal";
import {
  Container,
  Section,
  Badge,
  Typography,
  ButtonLink,
  Divider,
} from "@/shared/ui";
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
        <Section id="introduction" className="text-center">
          <Reveal>
            <Badge>{t("intro")}</Badge>
            <Typography className="my-6">{t("title")}</Typography>
            <p className="copy mx-auto max-w-2xl">{t("description")}</p>
          </Reveal>
        </Section>
        <Divider />
        <Section id="catalog">
          <div className="flex flex-wrap gap-6 justify-between items-end mb-10">
            <div>
              <Badge>{t("label")}</Badge>
              <Typography className="mt-4">{t("catalog")}</Typography>
            </div>
            <ButtonLink href="/collection">{t("all")}</ButtonLink>
          </div>
          <Catalog />
        </Section>
      </Container>
      <div className="bg-deep">
        <Container className="grid md:grid-cols-2 items-center gap-[7vw]">
          <div className="relative min-h-72 h-full">
            <Image
              src="/images/craft.webp"
              fill
              sizes="(max-width:768px) 100vw, 50vw"
              alt=""
              className="object-cover object-[76%_center]"
            />
          </div>
          <Section>
            <Reveal>
              <Badge>{t("heritage")}</Badge>
              <Typography className="my-6">{t("story")}</Typography>
              <p className="copy mb-9">{t("detail")}</p>
              <ButtonLink href="/about">{t("about")}</ButtonLink>
            </Reveal>
          </Section>
        </Container>
      </div>
    </>
  );
}
