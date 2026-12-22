import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/config/routing";
import { Money } from "@/features/cart/actions";
import { featured, productPath } from "../catalog/data";
import { useSpecifications } from "../catalog/specifications";
import { ArrowUpRight } from "lucide-react";
export function Comparison() {
  const t = useTranslations("catalog");
  const specs = useSpecifications();
  const collection = useTranslations("collection");
  return (
    <>
      <table className="comparison">
        <caption className="sr-only">{collection("title")}</caption>
        <thead>
          <tr>
            <td />
            {featured.map((item) => (
              <th key={item.id} scope="col">
                <Link href={productPath(item.id)}>
                  <Image
                    src={item.image}
                    width={696}
                    height={696}
                    sizes="22vw"
                    alt=""
                  />
                  <span>
                    {t(`${item.id}.name`)}
                    <ArrowUpRight size={16} className="rtl:-scale-x-100" />
                  </span>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {specs.map(({ label, value }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {featured.map((item) => (
                <td key={item.id}>{value(item)}</td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="row">{t("price")}</th>
            {featured.map((item) => (
              <td key={item.id}>
                <Money amount={item.priceToman} />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="sample-note">{collection("sampleNote")}</p>
    </>
  );
}
