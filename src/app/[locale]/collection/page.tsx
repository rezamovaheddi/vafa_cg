import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container, Typography, Badge, Section } from "@/shared/ui";
import { Editions } from "@/features/collection/editions";
import { pageMetadata } from "@/shared/lib/metadata";
import type { PageProps } from "@/shared/types/i18n";
export async function generateMetadata({ params }: PageProps) {
  return pageMetadata((await params).locale, "collection");
}
export default async function Collection({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("collection");
  return (
    <Container className="inner-page">
      <Section className="grid gap-10 md:grid-cols-2 md:gap-[6vw] items-center">
        <div>
          <Badge>{t("eyebrow")}</Badge>
          <Typography as="h1" className="my-6">
            {t("title")}
          </Typography>
          <p className="copy">{t("description")}</p>
        </div>
        <div className="relative aspect-[5/4]">
          <Image
            src="/images/humidor.webp"
            alt={t("image")}
            fill
            preload
            sizes="(max-width:768px) 90vw, 45vw"
            className="object-cover object-right"
          />
        </div>
      </Section>
      <Editions />
    </Container>
  );
}
