import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/config/routing";
import type { Product } from "@/entities/product";
import { productPath } from "../catalog/data";

export function ProductStrip({ items }: { items: readonly Product[] }) {
  const t = useTranslations("catalog");
  return (
    <div className="product-strip">
      {items.map(({ id, image }) => (
        <Link key={id} href={productPath(id)}>
          <Image src={image} alt="" width={74} height={74} />
          <span>
            <strong>{t(`${id}.name`)}</strong>
            <small>
              {t(`${id}.cut`)} · {t(`${id}.leaf`)}
            </small>
          </span>
          <ArrowUpRight size={18} className="rtl:-scale-x-100" />
        </Link>
      ))}
    </div>
  );
}
