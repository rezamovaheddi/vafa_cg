import { useTranslations } from "next-intl";
import { Link } from "@/config/routing";
import { Mark } from "@/shared/components/mark";
export function Brand({ onClick }: { onClick?: () => void }) {
  const t = useTranslations("brand");
  return (
    <Link
      href="/"
      onClick={onClick}
      className="brand inline-flex items-center gap-3 text-gold"
      aria-label={t("name")}
    >
      <Mark className="w-12 md:w-14" />
      <span lang="en" dir="ltr">
        {t("latin")}
      </span>
    </Link>
  );
}
