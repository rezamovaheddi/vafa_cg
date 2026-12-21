import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container, Section, Badge, Typography } from "@/shared/ui";
import { Reveal } from "@/shared/components/reveal";
import { pageMetadata } from "@/shared/lib/metadata";
import { contactEmail } from "@/shared/constants/brand";
import type { PageProps } from "@/shared/types/i18n";
export async function generateMetadata({ params }: PageProps) {
  return pageMetadata((await params).locale, "about");
}
export default async function About({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("about");
  return (
    <Container className="inner-page">
      <Section className="text-center">
        <Badge>{t("eyebrow")}</Badge>
        <Typography as="h1" className="mt-5 mb-12">
          {t("title")}
        </Typography>
        <div className="relative h-[52svh] min-h-72">
          <Image
            src="/images/tobacco/craft.webp"
            alt={t("image")}
            fill
            sizes="90vw"
            className="object-cover object-[75%_center]"
            preload
          />
        </div>
      </Section>
      <Reveal>
        <div className="grid md:grid-cols-2 items-center gap-12 md:gap-[9vw]">
          <div className="grid gap-12">
            {(["history", "identity", "design"] as const).map((key) => (
              <section key={key} id={key}>
                <Typography className="mb-4">{t(key)}</Typography>
                <p className="copy">{t(`${key}Text`)}</p>
              </section>
            ))}
          </div>
          <div className="relative aspect-[4/5]">
            <Image
              src="/images/tobacco/signature.webp"
              fill
              alt={t("band")}
              sizes="(max-width:768px) 90vw, 42vw"
              className="object-cover object-[90%_center]"
            />
          </div>
        </div>
      </Reveal>
      <Section className="text-center">
        <Reveal>
          <Typography id="contact">{t("contact")}</Typography>
          <p className="copy my-5">{t("contactText")}</p>
          <a
            dir="ltr"
            href={`mailto:${contactEmail}`}
            className="text-gold text-xl underline underline-offset-8"
          >
            {contactEmail}
          </a>
        </Reveal>
      </Section>
    </Container>
  );
}
