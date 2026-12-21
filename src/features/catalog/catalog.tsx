import { useTranslations, useFormatter } from "next-intl";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/config/routing";
import { Card, Typography } from "@/shared/ui";
import { Reveal } from "@/shared/components/reveal";
import { SaveProduct } from "@/features/saved/favourites";
import { products, productPath } from "./data";
import type { ProductId } from "@/entities/product";

export function Catalog({ exclude }: { exclude?: ProductId }) {
  const t = useTranslations("catalog"),
    fmt = useFormatter();
  return (
    <div className="catalog-grid">
      {products
        .filter((item) => item.id !== exclude)
        .map((item, i) => (
          <Reveal key={item.id} delay={i * 0.08}>
            <Card className="product-card">
              <Link className="product-link" href={productPath(item.id)}>
                <div className="product-photo">
                  <Image
                    src={item.image}
                    alt={t("image", { name: t(`${item.id}.name`) })}
                    width={696}
                    height={696}
                    sizes="(max-width:640px) 90vw, 30vw"
                  />
                  {item.sample && <span className="sample">{t("sample")}</span>}
                </div>
                <div className="product-info">
                  <div className="flex items-center justify-between gap-3">
                    <Typography as="h3">{t(`${item.id}.name`)}</Typography>
                    <span className="text-sm text-muted">
                      {t("grams", { value: fmt.number(item.weightGrams) })}
                    </span>
                  </div>
                  <p className="text-muted mt-2 text-sm">
                    {t(`${item.id}.leaf`)} · {t(`${item.id}.cut`)}
                  </p>
                  <span className="details-link label">
                    {t("details")}
                    <ArrowUpRight
                      className="rtl:-scale-x-100"
                      size={20}
                      strokeWidth={1.5}
                    />
                  </span>
                </div>
              </Link>
              <SaveProduct id={item.id} />
            </Card>
          </Reveal>
        ))}
    </div>
  );
}
