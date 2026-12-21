"use client";
import { useState } from "react";
import { useTranslations, useFormatter } from "next-intl";
import Image from "next/image";
import { ArrowUpRight, ArrowLeftRight } from "lucide-react";
import { Link } from "@/config/routing";
import { Card, Typography } from "@/shared/ui";
import { Reveal } from "@/shared/components/reveal";
import { SaveProduct } from "@/features/saved/favourites";
import { products, productPath } from "./data";
import { QuickView } from "./quick-view";
import type { Product, ProductId } from "@/entities/product";

const cuts = [...new Map(products.map(({ cut, id }) => [cut, id]))];

export function Catalog({ exclude }: { exclude?: ProductId }) {
  const t = useTranslations("catalog"),
    home = useTranslations("home");
  const [cut, setCut] = useState<Product["cut"] | null>(null);
  const items = products.filter((item) =>
    exclude ? item.id !== exclude : !cut || item.cut === cut,
  );
  return (
    <>
      {!exclude && (
        <div className="range-heading">
          <Typography>{home("title")}</Typography>
          <div className="cut-filters" role="group" aria-label={t("cut")}>
            <button
              type="button"
              aria-pressed={!cut}
              onClick={() => setCut(null)}
            >
              {t("all")}
            </button>
            {cuts.map(([value, id]) => (
              <button
                type="button"
                key={value}
                aria-pressed={cut === value}
                onClick={() => setCut(value)}
              >
                {t(`${id}.cut`)}
              </button>
            ))}
          </div>
          <Link href="/collection" className="compare-link">
            <ArrowLeftRight size={18} />
            {home("all")}
          </Link>
        </div>
      )}
      <div className="catalog-grid" aria-live="polite">
        {items.map((item, i) => (
          <Reveal key={item.id} delay={i * 0.06}>
            <ProductCard item={item} expanded={items.length === 1} />
          </Reveal>
        ))}
      </div>
    </>
  );
}

function ProductCard({ item, expanded }: { item: Product; expanded: boolean }) {
  const t = useTranslations("catalog"),
    fmt = useFormatter();
  const name = t(`${item.id}.name`);
  return (
    <Card className="product-card">
      <Link className="product-link" href={productPath(item.id)}>
        <div className="product-photo">
          <Image
            src={item.image}
            alt={t("image", { name })}
            width={696}
            height={696}
            sizes="(max-width:640px) 90vw, 30vw"
          />
          <span className="weight">
            {t("grams", { value: fmt.number(item.weightGrams) })}
          </span>
        </div>
        <div className="product-info">
          <div className="flex items-center gap-3">
            <Typography as="h3">{name}</Typography>
            {item.sample && <span className="sample">{t("sample")}</span>}
          </div>
          <p className="text-muted mt-2 text-sm">
            {t(`${item.id}.leaf`)} · {t(`${item.id}.cut`)}
          </p>
          {expanded && <p className="copy mt-4">{t(`${item.id}.detail`)}</p>}
          <span className="details-link">
            {t("details")}
            <ArrowUpRight className="rtl:-scale-x-100" size={18} />
          </span>
        </div>
      </Link>
      <SaveProduct id={item.id} />
      <QuickView item={item} />
    </Card>
  );
}
