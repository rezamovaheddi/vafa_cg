import Image from "next/image";
import { useTranslations } from "next-intl";
import type { Product } from "@/entities/product";

export function ProductArt({ item }: { item: Product }) {
  const t = useTranslations("catalog");
  return (
    <span
      className="product-photo"
      data-format={item.id === "classic" ? "wide" : undefined}
    >
      <Image
        src={item.image}
        alt={t("image", { name: t(`${item.id}.name`) })}
        width={696}
        height={696}
        sizes="(max-width:640px) 88vw, 32vw"
      />
    </span>
  );
}
