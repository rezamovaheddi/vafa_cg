import { useFormatter, useTranslations } from "next-intl";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Link } from "@/config/routing";
import { ProductArt } from "@/features/catalog/art";
import { productPath } from "@/features/catalog/data";
import { Money } from "./actions";
import { changeQuantity, maxQuantity, type useCart } from "./use-cart";

export type Cart = ReturnType<typeof useCart>;
export function OrderLines({
  lines,
  editable = false,
}: {
  lines: Cart["lines"];
  editable?: boolean;
}) {
  const t = useTranslations();
  const fmt = useFormatter();
  return (
    <ul className={editable ? "bag-lines" : "summary-lines"}>
      {lines.map(({ item, quantity, amount }) => {
        const { id } = item;
        const name = t("catalog.title", { name: t(`catalog.${id}.name`) });
        const remove = (
          <button
            type="button"
            aria-label={t("cart.remove", { name })}
            onClick={() => changeQuantity(id, -quantity)}
          >
            <Trash2 size={17} />
          </button>
        );
        return (
          <li key={id}>
            <ProductArt item={item} />
            <div>
              {editable ? (
                <Link href={productPath(id)}>{name}</Link>
              ) : (
                <strong>{name}</strong>
              )}
              <p>
                {t(`catalog.${id}.cut`)} ·{" "}
                {t("catalog.grams", { value: fmt.number(item.weightGrams) })}
              </p>
              {!editable && (
                <p>{t("cart.quantity", { count: fmt.number(quantity) })}</p>
              )}
            </div>
            {editable && (
              <div className="quantity">
                <button
                  type="button"
                  disabled={quantity >= maxQuantity}
                  aria-label={t("cart.increase", { name })}
                  onClick={() => changeQuantity(id, 1)}
                >
                  <Plus size={17} />
                </button>
                <output>{fmt.number(quantity)}</output>
                {quantity === 1 ? (
                  remove
                ) : (
                  <button
                    type="button"
                    aria-label={t("cart.decrease", { name })}
                    onClick={() => changeQuantity(id, -1)}
                  >
                    <Minus size={17} />
                  </button>
                )}
              </div>
            )}
            <Money amount={amount} />
            {editable && quantity > 1 && (
              <div className="remove-line">{remove}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
