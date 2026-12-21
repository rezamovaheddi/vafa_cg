import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container, Typography, Badge, Section } from "@/shared/ui";
import { Comparison } from "@/features/collection/comparison";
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
      <Section className="text-center">
        <Badge>{t("eyebrow")}</Badge>
        <Typography as="h1" className="mt-3 mb-4">
          {t("title")}
        </Typography>
        <p className="copy mb-9">{t("description")}</p>
        <Comparison />
      </Section>
    </Container>
  );
}
