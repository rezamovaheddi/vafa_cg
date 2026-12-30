import { useTranslations } from "next-intl";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { Link } from "@/config/routing";
export function EmptyPanel({
  icon: Icon,
  text,
}: {
  icon: LucideIcon;
  text: string;
}) {
  const t = useTranslations("account");
  return (
    <div className="account-empty">
      <Icon size={28} />
      <h3>{text}</h3>
      <Link href="/products" className="panel-button">
        {t("browse")}
        <ArrowRight className="forward" size={15} />
      </Link>
    </div>
  );
}
