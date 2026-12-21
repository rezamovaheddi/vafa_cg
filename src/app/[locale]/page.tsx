import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeftRight, BookOpen, LayoutGrid, Leaf } from "lucide-react";
import { Link } from "@/config/routing";
import { Hero } from "@/features/home/hero";
import { CatalogSwitch } from "@/features/home/catalog-switch";
import { RecentlyViewed } from "@/features/home/recent";
import { Favourites } from "@/features/saved/favourites";
import { Container, Typography } from "@/shared/ui";
import { pageMetadata } from "@/shared/lib/metadata";
import type { PageProps } from "@/shared/types/i18n";
export async function generateMetadata({ params }: PageProps) {
  return pageMetadata((await params).locale, "home");
}
export default async function Home({ params }: PageProps) {
  setRequestLocale((await params).locale);
  const t = await getTranslations();
  const links = [
    {
      icon: LayoutGrid,
      label: t("shop.shop"),
      hint: t("shop.browseHint"),
      href: "/products",
    },
    {
      icon: ArrowLeftRight,
      label: t("nav.collection"),
      hint: t("shop.compareHint"),
      href: "/collection",
    },
    {
      icon: BookOpen,
      label: t("store.book"),
      hint: t("shop.guideHint"),
      href: "#guide",
    },
    {
      icon: Leaf,
      label: t("nav.about"),
      hint: t("shop.aboutHint"),
      href: "/about",
    },
  ];
  return (
    <>
      <Hero />
      <div className="boutique">
        <Container className="shop-shell">
          <CatalogSwitch />
          <RecentlyViewed />
          <section className="shelf-banner" id="shelf">
            <div>
              <span>{t("store.showcase")}</span>
              <Typography>{t("store.shelf")}</Typography>
              <p>{t("store.shelfInfo")}</p>
              <div className="shelf-actions">
                <Favourites banner />
                <a href="#guide">{t("shop.reading")}</a>
              </div>
            </div>
            <div className="shelf-links">
              {links.map(({ icon: Icon, label, hint, href }) => {
                const Entry = href.startsWith("#") ? "a" : Link;
                return (
                  <Entry key={href} href={href}>
                    <strong>
                      <Icon size={17} />
                      {label}
                    </strong>
                    <span>{hint}</span>
                  </Entry>
                );
              })}
            </div>
          </section>
        </Container>
      </div>
    </>
  );
}
