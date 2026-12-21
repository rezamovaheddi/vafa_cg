import { useFormatter, useTranslations } from "next-intl";
import type { Cigar } from "@/entities/cigar";
export function Specifications({ item }: { item: Cigar }) {
  const t = useTranslations("catalog"),
    fmt = useFormatter();
  const values = {
    format: t(`${item.id}.format`),
    length: t("mm", { value: fmt.number(item.lengthMm) }),
    gauge: fmt.number(item.ringGauge),
    wrapper: t(`${item.id}.wrapper`),
    profile: t(`${item.id}.profile`),
  };
  return (
    <dl>
      {(Object.keys(values) as (keyof typeof values)[]).map((key) => (
        <div
          key={key}
          className="flex gap-6 justify-between border-t border-line py-3 text-sm"
        >
          <dt className="text-ivory/70 shrink-0">{t(key)}</dt>
          <dd className="text-end">{values[key]}</dd>
        </div>
      ))}
    </dl>
  );
}
