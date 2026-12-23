"use client";
import { useState } from "react";
import { Minus, Plus, ShoppingBasket, ShoppingCart } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Link, useRouter } from "@/config/routing";
import type { Product } from "@/entities/product";
import { changeQuantity, maxQuantity, useCart } from "./use-cart";

export function CartLink({ basket = false }: { basket?: boolean }) {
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
      {basket ? <ShoppingBasket /> : <ShoppingCart />}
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
  withQuantity = false,
}: {
  item: Product;
  onAdd?: () => void;
  withQuantity?: boolean;
}) {
  const router = useRouter();
  const t = useTranslations("cart");
  const catalog = useTranslations("catalog");
  const fmt = useFormatter();
  const name = catalog(`${item.id}.name`);
  const [requested, setRequested] = useState(1);
  const { lines } = useCart();
  const inCart = lines.find((line) => line.item.id === item.id)?.quantity ?? 0;
  const remaining = maxQuantity - inCart;
  const quantity = Math.min(requested, remaining);
  return (
    <>
      {withQuantity && remaining > 0 && (
        <div className="quantity" dir="ltr">
          <button
            type="button"
            disabled={quantity <= 1}
            aria-label={t("decrease", { name })}
            onClick={() => setRequested(quantity - 1)}
          >
            <Minus size={18} />
          </button>
          <output>{fmt.number(quantity)}</output>
          <button
            type="button"
            disabled={quantity >= remaining}
            aria-label={t("increase", { name })}
            onClick={() => setRequested(quantity + 1)}
          >
            <Plus size={18} />
          </button>
        </div>
      )}
      <div className="buy-row">
        {quantity > 0 && (
          <strong aria-live="polite">
            {withQuantity && (
              <span className="price-label">{t("totalPrice")}</span>
            )}
            <Money amount={item.priceToman * quantity} />
          </strong>
        )}
        <button
          className="add-to-cart label"
          type="button"
          onClick={() => {
            if (quantity > 0) changeQuantity(item.id, quantity);
            onAdd?.();
            router.push("/cart");
          }}
        >
          <span dir="auto">{quantity > 0 ? t("add") : t("bag")}</span>
          <span className="basket-icon">
            <ShoppingBasket size={20} />
          </span>
        </button>
      </div>
    </>
  );
}
