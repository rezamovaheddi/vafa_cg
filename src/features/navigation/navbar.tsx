"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { CartLink } from "@/features/cart/actions";
import {
  ArrowRight,
  Menu,
  LayoutGrid,
  ArrowLeftRight,
  House,
  Leaf,
} from "lucide-react";
import { Link, usePathname } from "@/config/routing";
import { IconButton } from "@/shared/ui";
import { Drawer } from "@/shared/ui/dialog";
import { pages } from "@/shared/constants/brand";
import { useScrolled } from "@/shared/hooks/use-scrolled";
import { LanguageSwitcher } from "../localization/language-switcher";
import { ProductSearch } from "../catalog/search";
import { Favourites } from "../saved/favourites";
import { Brand } from "./brand";

export function Navbar() {
  const t = useTranslations("nav"),
    path = usePathname(),
    scrolled = useScrolled();
  const store = useTranslations("store");
  const [open, setOpen] = useState(false);
  const [catalog, setCatalog] = useState(false);
  useEffect(() => {
    const section = document.getElementById("catalog");
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => setCatalog(entry.isIntersecting),
      { rootMargin: "-20% 0px -45%" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [path]);
  const shop = useTranslations("shop");
  if (path === "/cart")
    return (
      <header className="checkout-header">
        <div className="shell">
          <Brand />
          <LanguageSwitcher />
          <Link href="/products">
            <ArrowRight className="ltr:rotate-180" size={18} />
            {shop("shop")}
          </Link>
        </div>
      </header>
    );
  const links = [
    {
      href: pages.home,
      label: t("home"),
      active: path === "/" && !(scrolled && catalog),
    },
    {
      href: pages.catalog,
      label: t("catalog"),
      active: path === "/" && scrolled && catalog,
    },
    {
      href: "/products",
      label: shop("shop"),
      active: path.startsWith("/products"),
    },
    {
      href: pages.collection,
      label: t("collection"),
      active: path === pages.collection,
    },
    { href: pages.about, label: t("about"), active: path === pages.about },
  ].map(({ href, label, active }) => (
    <Link
      href={href}
      key={href}
      aria-current={active ? "location" : undefined}
      onClick={() => setOpen(false)}
    >
      {label}
    </Link>
  ));
  return (
    <>
      <a href="#main" className="skip">
        {t("skip")}
      </a>
      <header className="site-header" data-scrolled={scrolled || path !== "/"}>
        <div className="header-bar shell">
          <Brand />
          <nav
            aria-label={t("menu")}
            className="desktop-nav label hidden md:flex"
          >
            {links}
          </nav>
          <div className="nav-actions">
            <ProductSearch />
            <Favourites />
            <CartLink />
            <LanguageSwitcher />
            <IconButton
              aria-label={t("menu")}
              aria-expanded={open}
              aria-haspopup="dialog"
              className="menu-toggle md:hidden!"
              onClick={() => setOpen(true)}
            >
              <Menu strokeWidth={1.4} />
            </IconButton>
          </div>
        </div>
      </header>
      <nav
        className="store-dock"
        aria-label={store("shortcuts")}
        data-visible={
          !path.startsWith("/products/") && (scrolled || path !== "/")
        }
      >
        <Link href="/" aria-current={path === "/" ? "page" : undefined}>
          <House />
          {t("home")}
        </Link>
        <Link
          href="/products"
          aria-current={
            path === "/products"
              ? "page"
              : path.startsWith("/products/")
                ? "location"
                : undefined
          }
        >
          <LayoutGrid />
          {shop("shop")}
        </Link>
        <Link
          href={pages.collection}
          aria-current={path === pages.collection ? "page" : undefined}
        >
          <ArrowLeftRight />
          {t("collection")}
        </Link>
        <Link
          href={pages.about}
          aria-current={path === pages.about ? "page" : undefined}
        >
          <Leaf />
          {t("about")}
        </Link>
      </nav>
      <Drawer
        label={t("menu")}
        closeLabel={t("close")}
        open={open}
        onClose={() => setOpen(false)}
      >
        <div className="p-7">
          <Brand onClick={() => setOpen(false)} />
          <nav
            className="mobile-nav flex flex-col mt-14"
            aria-label={t("menu")}
          >
            {links}
          </nav>
        </div>
      </Drawer>
    </>
  );
}
