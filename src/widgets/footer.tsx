import { useTranslations, useFormatter } from "next-intl";
import { ArrowUp } from "lucide-react";
import { phone, whatsapp } from "@/shared/constants/brand";
import { Brand } from "@/features/navigation/brand";
import { Link } from "@/config/routing";
import { Container } from "@/shared/ui";
export function Footer() {
  const t = useTranslations(),
    fmt = useFormatter();
  return (
    <footer>
      <Container className="shop-shell">
        <div className="footer-line">
          <div>
            <Brand />
            <p>{t("footer.notice")}</p>
          </div>
          <span>
            {t("footer.copyright", {
              year: fmt.number(new Date().getFullYear(), {
                useGrouping: false,
              }),
            })}
          </span>
          <a className="icon-button" href="#top" aria-label={t("nav.back")}>
            <ArrowUp />
          </a>
        </div>
        <nav aria-label={t("nav.footer")}>
          <Link href="/">{t("nav.home")}</Link>
          <Link href="/products">{t("shop.shop")}</Link>
          <Link href="/collection">{t("home.all")}</Link>
          <a dir="ltr" href={`tel:${phone}`}>
            {t("about.phone")}
          </a>
          <Link href="/account">{t("account.title")}</Link>
          <Link href="/about">{t("nav.about")}</Link>
          <a href={whatsapp}>{t("about.chat")}</a>
        </nav>
      </Container>
    </footer>
  );
}
