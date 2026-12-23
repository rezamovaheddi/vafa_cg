import { useTranslations } from "next-intl";
import { Link } from "@/config/routing";
export function Brand({ onClick }: { onClick?: () => void }) {
  const t = useTranslations("brand");
  return (
    <Link
      href="/"
      onClick={onClick}
      className="brand inline-flex items-center gap-3 text-gold"
      aria-label={t("name")}
    >
      <span>VAFA</span>
    </Link>
  );
}
