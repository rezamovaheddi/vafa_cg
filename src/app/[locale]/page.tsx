import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeftRight, LayoutGrid, Leaf } from "lucide-react";
import { Link } from "@/config/routing";
import { Hero } from "@/features/home/hero";
import { Catalog } from "@/features/catalog/catalog";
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
          <div id="catalog">
            <Catalog />
          </div>
          <RecentlyViewed />
          <section className="shelf-banner" id="shelf">
            <div>
              <span>{t("store.showcase")}</span>
              <Typography>{t("store.shelf")}</Typography>
              <p>{t("store.shelfInfo")}</p>
              <div className="shelf-actions">
                <Favourites banner />
              </div>
            </div>
            <div className="shelf-links">
              {links.map(({ icon: Icon, label, hint, href }) => {
                return (
                  <Link key={href} href={href}>
                    <strong>
                      <Icon size={17} />
                      {label}
                    </strong>
                    <span>{hint}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        </Container>
      </div>
    </>
  );
}
