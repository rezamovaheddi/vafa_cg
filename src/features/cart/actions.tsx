"use client";
import { ShoppingCart } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Link, useRouter } from "@/config/routing";
import type { Product } from "@/entities/product";
import { changeQuantity, useCart } from "./use-cart";

export function CartLink() {
  const t = useTranslations("cart");
  const fmt = useFormatter();
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      className="icon-button cart-link"
      aria-label={count ? t("count", { count: fmt.number(count) }) : t("bag")}
      title={t("bag")}
    >
      <ShoppingCart />
      {count > 0 && <span>{fmt.number(count)}</span>}
    </Link>
  );
}

export function Money({ amount }: { amount: number }) {
  const t = useTranslations("cart");
  const fmt = useFormatter();
  return (
    <span className="money">
      <bdi>{fmt.number(amount)}</bdi> <small>{t("currency")}</small>{" "}
      <small className="trial">{t("sample")}</small>
    </span>
  );
}

export function AddToCart({
  item,
  onAdd,
}: {
  item: Product;
  onAdd?: () => void;
}) {
  const router = useRouter();
  const t = useTranslations("cart");
  return (
    <div className="buy-row">
      <strong>
        <Money amount={item.priceToman} />
      </strong>
      <button
        className="button label"
        type="button"
        onClick={() => {
          changeQuantity(item.id, 1);
          onAdd?.();
          router.push("/cart");
        }}
      >
        <ShoppingCart size={20} />
        {t("add")}
      </button>
    </div>
  );
}
