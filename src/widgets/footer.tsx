import { useLocale, useTranslations, useFormatter } from "next-intl";
import { ArrowUp } from "lucide-react";
import { Brand } from "@/features/navigation/brand";
import { Link } from "@/config/routing";
import { Container } from "@/shared/ui";
export function Footer() {
  const locale = useLocale();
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
          <a href={`/${locale}#guide`}>{t("store.book")}</a>
          <Link href="/collection">{t("home.all")}</Link>
          <Link href="/#shelf">{t("store.shelf")}</Link>
          <Link href="/about">{t("nav.about")}</Link>
          <Link href="/about#contact">{t("about.contact")}</Link>
        </nav>
      </Container>
    </footer>
  );
}
