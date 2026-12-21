import { useTranslations } from "next-intl";
import { Link } from "@/config/routing";
export function Breadcrumbs({
  current,
  product = false,
}: {
  current: string;
  product?: boolean;
}) {
  const t = useTranslations();
  return (
    <nav className="crumbs" aria-label={t("shop.breadcrumbs")}>
      <Link href="/">{t("nav.home")}</Link>
      {product && <Link href="/products">{t("nav.catalog")}</Link>}
      <span aria-current="page">{current}</span>
    </nav>
  );
}
