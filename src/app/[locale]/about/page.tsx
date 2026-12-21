import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Container, ButtonLink, Typography } from "@/shared/ui";
import { Breadcrumbs } from "@/features/catalog/breadcrumbs";
import { Mark } from "@/shared/components/mark";

import { pageMetadata } from "@/shared/lib/metadata";
import { contactEmail } from "@/shared/constants/brand";
import type { PageProps } from "@/shared/types/i18n";
export async function generateMetadata({ params }: PageProps) {
  return pageMetadata((await params).locale, "about");
}
export default async function About({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <Container className="inner-page shop-page">
      <Breadcrumbs current={t("nav.about")} />
      <div className="about-panel">
        <div>
          <small lang="en">Vafa Cigar</small>
          <Typography as="h1">{t("about.title")}</Typography>
          <p>{t("store.brandLine")}</p>
          <ButtonLink href="/products">{t("shop.browse")}</ButtonLink>
        </div>
        <div className="brand-seal">
          <Mark />
        </div>
      </div>
      <div className="shop-heading">
        <small lang="en">Vafa Collection</small>
        <Typography>{t("shop.aboutIntro")}</Typography>
      </div>
      <div className="about-cards">
        {(["history", "identity", "design"] as const).map((id, i) => (
          <section key={id} id={id}>
            <strong>
              {(i + 1).toLocaleString(locale, { minimumIntegerDigits: 2 })}
            </strong>
            <Typography as="h3">{t(`about.${id}`)}</Typography>
            <p>{t(`about.${id}Text`)}</p>
          </section>
        ))}
      </div>
      <section className="about-leaf" id="leaf">
        <Image
          src="/images/tobacco/craft.webp"
          width={960}
          height={540}
          sizes="(max-width:767px) 90vw, 45vw"
          alt={t("about.image")}
        />
        <div>
          <Typography>{t("home.story")}</Typography>
          <p>{t("home.detail")}</p>
          <a href={`/${locale}#guide`}>{t("shop.reading")}</a>
        </div>
      </section>
      <section className="contact-panel" id="contact">
        <div>
          <Typography>{t("about.contact")}</Typography>
          <p>{t("about.contactText")}</p>
        </div>
        <a dir="ltr" href={`mailto:${contactEmail}`}>
          {contactEmail}
        </a>
      </section>
    </Container>
  );
}
