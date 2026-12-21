import { useTranslations, useFormatter } from "next-intl";
import { ArrowUp } from "lucide-react";
import { Brand } from "@/features/navigation/brand";
import { Container, Divider } from "@/shared/ui";
import { Link } from "@/config/routing";
import { pages, type Page } from "@/shared/constants/brand";
export function Footer() {
  const t = useTranslations(),
    fmt = useFormatter();
  return (
    <footer className="bg-ink py-12 border-t border-line">
      <Container>
        <div className="flex flex-wrap gap-8 justify-between items-center pb-8">
          <Brand />
          <nav
            className="flex flex-wrap gap-6 label max-md:order-last max-md:w-full"
            aria-label={t("nav.footer")}
          >
            {(Object.keys(pages) as Page[]).map((key) => (
              <Link key={key} href={pages[key]}>
                {t(`nav.${key}`)}
              </Link>
            ))}
          </nav>
          <a href="#top" className="icon-button" aria-label={t("nav.back")}>
            <ArrowUp size={18} />
          </a>
        </div>
        <Divider />
        <div className="flex flex-wrap gap-4 justify-between pt-7 text-sm text-ivory/70">
          <span>
            {t("footer.copyright", {
              year: fmt.number(new Date().getFullYear(), {
                useGrouping: false,
              }),
            })}
          </span>
          <span>{t("footer.notice")}</span>
        </div>
      </Container>
    </footer>
  );
}
