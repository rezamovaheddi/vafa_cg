import Image from "next/image";
import { useTranslations } from "next-intl";
import { Phone } from "lucide-react";
import { phone } from "@/shared/constants/brand";
import { ButtonLink } from "@/shared/ui";

export function Hero() {
  const t = useTranslations();
  return (
    <section className="hero hero-banner">
      <Image
        src="/images/tobacco/hero-tobacco-classic.webp"
        alt=""
        fill
        sizes="100vw"
        quality={88}
        preload
      />
      <div className="hero-banner-content">
        <h1>{t("brand.name")}</h1>
        <p>{t("hero.intro")}</p>
        <div className="hero-banner-actions">
          <ButtonLink className="browse-link" href="/products">
            {t("hero.explore")}
          </ButtonLink>
          <a href={`tel:${phone}`} dir="ltr">
            <Phone size={18} />
            {t("about.phone")}
          </a>
        </div>
      </div>
    </section>
  );
}
