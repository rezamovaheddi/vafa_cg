import { useTranslations, useFormatter } from "next-intl";
import {
  ArrowUp,
  BookOpen,
  Leaf,
  LayoutGrid,
  ArrowLeftRight,
} from "lucide-react";
import { Brand } from "@/features/navigation/brand";
import { Container } from "@/shared/ui";
import { Link } from "@/config/routing";
import { pages, type Page } from "@/shared/constants/brand";
import { products, productPath } from "@/features/catalog/data";
export function Footer() {
  const t = useTranslations(),
    fmt = useFormatter();
  const links = [
    { icon: LayoutGrid, label: t("store.categories"), href: pages.catalog },
    { icon: BookOpen, label: t("store.book"), href: "/#guide" },
    { icon: ArrowLeftRight, label: t("home.all"), href: pages.collection },
    { icon: Leaf, label: t("store.leafTitle"), href: "/#leaf" },
  ];
  return (
    <footer>
      <Container>
        <nav className="store-links" aria-label={t("store.guide")}>
          {links.map(({ icon: Icon, label, href }) => (
            <Link key={href} href={href}>
              <span>
                <Icon size={20} strokeWidth={1.6} />
              </span>
              {label}
            </Link>
          ))}
        </nav>
        <div className="footer-grid">
          <div>
            <Brand />
            <p>{t("store.brandLine")}</p>
          </div>
          <nav aria-label={t("nav.footer")}>
            <h2>{t("store.shortcuts")}</h2>
            {(Object.keys(pages) as Page[]).map((key) => (
              <Link key={key} href={pages[key]}>
                {t(`nav.${key}`)}
              </Link>
            ))}
          </nav>
          <div>
            <h2>{t("home.title")}</h2>
            {products.map(({ id }) => (
              <Link key={id} href={productPath(id)}>
                {t("catalog.title", { name: t(`catalog.${id}.name`) })}
              </Link>
            ))}
          </div>
          <div>
            <h2>{t("store.about")}</h2>
            <Link href="/about#identity">{t("about.identity")}</Link>
            <Link href="/about#design">{t("about.design")}</Link>
            <Link href="/about#contact">{t("about.contact")}</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            {t("footer.copyright", {
              year: fmt.number(new Date().getFullYear(), {
                useGrouping: false,
              }),
            })}
          </span>
          <span>{t("footer.notice")}</span>
          <a href="#top" className="icon-button" aria-label={t("nav.back")}>
            <ArrowUp size={18} />
          </a>
        </div>
      </Container>
    </footer>
  );
}
