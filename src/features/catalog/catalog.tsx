"use client";
import { useState } from "react";
import { useTranslations, useFormatter } from "next-intl";
import Image from "next/image";
import { ArrowRight, ArrowLeftRight, LayoutGrid } from "lucide-react";
import { Link } from "@/config/routing";
import { Card, Typography } from "@/shared/ui";
import { Reveal } from "@/shared/components/reveal";
import { SaveProduct } from "@/features/saved/favourites";
import { products, productPath } from "./data";
import { QuickView } from "./quick-view";
import type { Product, ProductId } from "@/entities/product";

const cuts = [...new Map(products.map(({ cut, id }) => [cut, id]))];

function CutIcon({ cut }: { cut: Product["cut"] }) {
  const count = { fine: 7, medium: 5, coarse: 3 }[cut];
  return (
    <svg
      viewBox="0 0 32 32"
      width={32}
      height={32}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth={8 / count}
    >
      {Array.from({ length: count }, (_, i) => (
        <path key={i} d={`M${6 + (i * 20) / (count - 1)} 5 c-7 8 7 14 0 22`} />
      ))}
    </svg>
  );
}

export function Catalog({ exclude }: { exclude?: ProductId }) {
  const t = useTranslations();
  const [cut, setCut] = useState<Product["cut"] | null>(null);
  const items = products.filter((item) =>
    exclude ? item.id !== exclude : !cut || item.cut === cut,
  );
  return (
    <>
      {!exclude && (
        <>
          <div className="category-head">
            <Typography>{t("store.categories")}</Typography>
            <p className="copy">{t("store.byCut")}</p>
          </div>
          <div
            className="cut-filters"
            role="group"
            aria-label={t("catalog.cut")}
          >
            <button
              type="button"
              aria-pressed={!cut}
              onClick={() => setCut(null)}
            >
              <span>
                <LayoutGrid size={30} strokeWidth={1.4} />
              </span>
              {t("catalog.all")}
            </button>
            {cuts.map(([value, id]) => (
              <button
                type="button"
                key={value}
                aria-pressed={cut === value}
                onClick={() => setCut(value)}
              >
                <span>
                  <CutIcon cut={value} />
                </span>
                {t(`catalog.${id}.cut`)}
              </button>
            ))}
          </div>
          <div className="store-title">
            <span>{t("store.products")}</span>
            <Typography>{t("home.title")}</Typography>
            <p className="copy">{t("store.description")}</p>
          </div>
        </>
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
    store = useTranslations("store"),
    fmt = useFormatter();
  const name = t(`${item.id}.name`);
  const compare = store("compareAction", { name });
  return (
    <Card className="product-card">
      <Link href={productPath(item.id)} className="product-link">
        <div className="product-photo">
          <Image
            src={item.image}
            alt={t("image", { name })}
            width={696}
            height={696}
            sizes="(max-width:640px) 80vw, 30vw"
          />
        </div>
        <div className="product-info">
          <span className="cut-label">{t(`${item.id}.cut`)}</span>
          <Typography as="h3">{t("title", { name })}</Typography>
          <p>{t(`${item.id}.leaf`)}</p>
          {expanded && <p className="copy">{t(`${item.id}.detail`)}</p>}
          <strong>{t("grams", { value: fmt.number(item.weightGrams) })}</strong>
          <span className="details-link">
            {t("details")}
            <ArrowRight className="rtl:rotate-180" size={18} />
          </span>
        </div>
      </Link>
      {item.sample && <span className="sample">{t("sample")}</span>}
      <div className="card-tools">
        <SaveProduct id={item.id} />
        <Link
          href="/collection"
          className="compare-link"
          title={compare}
          aria-label={compare}
        >
          <ArrowLeftRight size={17} />
        </Link>
        <QuickView item={item} />
      </div>
    </Card>
  );
}
