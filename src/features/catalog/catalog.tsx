"use client";
import { useState } from "react";
import { useTranslations, useFormatter } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/config/routing";
import { Card, Typography, ButtonLink } from "@/shared/ui";
import { Reveal } from "@/shared/components/reveal";
import { SaveProduct } from "@/features/saved/favourites";
import { products, productPath } from "./data";
import { QuickView } from "./quick-view";
import { ProductArt } from "./art";
import type { Product } from "@/entities/product";

export const cuts = [...new Map(products.map(({ cut, id }) => [cut, id]))];

export function Catalog() {
  const t = useTranslations();
  const [cut, setCut] = useState<Product["cut"] | null>(null);
  return (
    <section className="home-collection">
      <div className="store-title">
        <Typography>{t("shop.selection")}</Typography>
        <p>{t("shop.intro")}</p>
      </div>
      <div className="cut-filters" role="group" aria-label={t("catalog.cut")}>
        <button type="button" aria-pressed={!cut} onClick={() => setCut(null)}>
          {t("catalog.all")}
        </button>
        {cuts.map(([value, id]) => (
          <button
            type="button"
            key={value}
            aria-pressed={cut === value}
            onClick={() => setCut(value)}
          >
            {t(`catalog.${id}.cut`)}
          </button>
        ))}
      </div>
      <ProductGrid
        featured
        items={products.filter((item) => !cut || item.cut === cut)}
      />
      <ButtonLink className="browse-link" href="/products">
        {t("shop.browse")}
      </ButtonLink>
    </section>
  );
}

export function ProductGrid({
  items,
  featured = false,
}: {
  items: readonly Product[];
  featured?: boolean;
}) {
  const t = useTranslations("catalog"),
    fmt = useFormatter();
  return (
    <div className="catalog-grid" aria-live="polite">
      {items.map((item, i) => {
        const name = t(`${item.id}.name`);
        return (
          <Reveal key={item.id} delay={i * 0.055}>
            <Card className="product-card">
              <Link
                href={productPath(item.id)}
                className="product-link"
                aria-label={t("title", { name })}
              >
                <ProductArt item={item} />
                {!featured && (
                  <small className="cut-label">{t(`${item.id}.cut`)}</small>
                )}
                <Typography as="h3">{t("title", { name })}</Typography>
              </Link>
              <div className="product-info">
                {featured && <p>{t(`${item.id}.detail`)}</p>}
                <div className="blend-meta">
                  <span>{t(`${item.id}.leaf`)}</span>
                  <span>{featured ? t(`${item.id}.cut`) : t("sample")}</span>
                </div>
                <div className="card-bottom">
                  <strong>
                    {t("grams", { value: fmt.number(item.weightGrams) })}
                  </strong>
                  {featured ? (
                    <QuickView item={item} />
                  ) : (
                    <Link className="details-link" href={productPath(item.id)}>
                      {t("details")}
                      <ArrowRight size={16} className="rtl:rotate-180" />
                    </Link>
                  )}
                </div>
              </div>
              <SaveProduct id={item.id} />
            </Card>
          </Reveal>
        );
      })}
    </div>
  );
}
