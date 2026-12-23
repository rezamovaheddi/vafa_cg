"use client";
import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight, Phone, ArrowLeft, ArrowRight } from "lucide-react";
import { phone } from "@/shared/constants/brand";
import { Link } from "@/config/routing";
import { featured, productPath } from "@/features/catalog/data";
import { Money } from "@/features/cart/actions";

export function Hero() {
  const t = useTranslations();
  const [index, setIndex] = useState(featured.length - 1);
  const item = featured[index];
  const photo = item.gallery?.[0] ?? item.image;
  const name = t(`catalog.${item.id}.name`);
  return (
    <section
      className="hero hero-banner"
      style={{ "--scene": `url("${photo}")` } as CSSProperties}
    >
      <div className="hero-shot">
        <Image
          src={photo}
          alt={name}
          fill
          sizes="(max-width: 700px) 100vw, 52vw"
          preload
          quality={88}
        />
      </div>
      <div className="hero-copy">
        <h1>{t("brand.name")}</h1>
        <p>{t("hero.intro")}</p>
        <div className="hero-actions">
          <Link className="glass browse-link" href="/products">
            {t("hero.explore")}
            <ArrowUpRight className="rtl:-scale-x-100" />
          </Link>
          <a
            className="glass"
            href={`tel:${phone}`}
            aria-label={t("about.phone")}
            dir="ltr"
          >
            <Phone size={18} />
          </a>
        </div>
      </div>
      <Link
        className="glass hero-tag"
        href={productPath(item.id)}
        aria-live="polite"
      >
        <span>
          {name}
          <ArrowUpRight size={17} className="rtl:-scale-x-100" />
        </span>
        <Money amount={item.priceToman} />
      </Link>
      <div className="hero-foot">
        <nav aria-label={t("catalog.category")}>
          {(["tobacco", "papers", "filters", "tools"] as const).map((key) => (
            <Link
              className="glass"
              key={key}
              href={`/products?category=${key}`}
            >
              {t(`catalog.categories.${key}`)}
            </Link>
          ))}
        </nav>
        <div className="hero-controls">
          {[-1, 1].map((step) => {
            const target = (index + step + featured.length) % featured.length;
            const Icon = step === 1 ? ArrowRight : ArrowLeft;
            return (
              <button
                key={step}
                type="button"
                className="glass"
                aria-label={t("catalog.image", {
                  name: t(`catalog.${featured[target].id}.name`),
                })}
                onClick={() => setIndex(target)}
              >
                <Icon className="rtl:rotate-180" size={19} />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
