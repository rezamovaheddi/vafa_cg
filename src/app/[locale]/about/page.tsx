import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Container, Typography } from "@/shared/ui";
import { Breadcrumbs } from "@/features/catalog/breadcrumbs";
import { pageMetadata } from "@/shared/lib/metadata";
import { contactEmail, phone, whatsapp } from "@/shared/constants/brand";
import type { PageProps } from "@/shared/types/i18n";

export async function generateMetadata({ params }: PageProps) {
  return pageMetadata((await params).locale, "about");
}
export default async function About({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("about");
  return (
    <Container className="inner-page shop-page">
      <Breadcrumbs current={t("title")} />
      <div className="about-leaf">
        <Image
          src="/images/tobacco/tobacco-farm-banner.webp"
          width={960}
          height={540}
          sizes="(max-width:767px) 90vw, 45vw"
          alt={t("image")}
        />
        <div>
          <Typography as="h1">{t("title")}</Typography>
          <p>{t("intro")}</p>
        </div>
      </div>
      <section className="contact-panel" id="contact">
        <Typography>{t("contact")}</Typography>
        <a dir="ltr" href={`tel:${phone}`}>
          {t("phone")}
        </a>
        <a href={whatsapp}>{t("chat")}</a>
        <a dir="ltr" href={`mailto:${contactEmail}`}>
          {contactEmail}
        </a>
      </section>
    </Container>
  );
}
