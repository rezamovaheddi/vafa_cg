"use client";
import { useTranslations } from "next-intl";
import { ShoppingBag } from "lucide-react";
import { useState } from "react";
import { Link } from "@/config/routing";
import type { ProductId } from "@/entities/product";
import { changeQuantity, useAccount } from "./store";

export function AddToCart({ id }: { id: ProductId }) {
  const t = useTranslations("account");
  const [added, setAdded] = useState(false);
  const { cart } = useAccount();
  return added && cart[id] ? (
    <Link className="button label" href="/account?view=cart">
      <ShoppingBag size={18} />
      {t("viewCart")}
    </Link>
  ) : (
    <button
      className="button label"
      disabled={(cart[id] ?? 0) >= 99}
      onClick={async () => {
        await changeQuantity(id, 1);
        setAdded(true);
      }}
    >
      <ShoppingBag size={18} />
      {t("add")}
    </button>
  );
}
