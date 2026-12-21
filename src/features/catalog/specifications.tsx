import { useFormatter, useTranslations } from "next-intl";
import type { Product } from "@/entities/product";

export function useSpecifications() {
  const t = useTranslations("catalog"),
    fmt = useFormatter();
  return [
    { label: t("leaf"), value: (item: Product) => t(`${item.id}.leaf`) },
    { label: t("cut"), value: (item: Product) => t(`${item.id}.cut`) },
    {
      label: t("weight"),
      value: (item: Product) =>
        t("grams", { value: fmt.number(item.weightGrams) }),
    },
    { label: t("pack"), value: (item: Product) => t(`${item.id}.pack`) },
  ];
}
export function Specifications({ item }: { item: Product }) {
  const specs = useSpecifications();
  return (
    <dl>
      {specs.map(({ label, value }) => (
        <div
          key={label}
          className="flex justify-between gap-5 py-3 border-t border-line"
        >
          <dt className="text-muted">{label}</dt>
          <dd className="text-end">{value(item)}</dd>
        </div>
      ))}
    </dl>
  );
}
