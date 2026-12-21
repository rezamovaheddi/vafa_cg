import Image from "next/image";
import { useTranslations } from "next-intl";
import type { Product } from "@/entities/product";

export function ProductArt({
  item,
  large = false,
}: {
  item: Product;
  large?: boolean;
}) {
  const t = useTranslations("catalog");
  return (
    <span className="product-photo">
      <span className="tin">
        <Image
          src={item.image}
          alt={t("image", { name: t(`${item.id}.name`) })}
          width={696}
          height={696}
          sizes={
            large
              ? "(max-width:767px) 90vw, 46vw"
              : "(max-width:640px) 82vw, 31vw"
          }
          preload={large}
        />
      </span>
    </span>
  );
}
