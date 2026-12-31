"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { CartLink } from "@/features/cart/actions";
import {
  ArrowRight,
  Menu,
  UserRound,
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
import { Favourites, SavedItems } from "../saved/favourites";
import { RecentlyViewed } from "../home/recent";
import { Brand } from "./brand";

export function Navbar() {
  const t = useTranslations("nav"),
    path = usePathname(),
    scrolled = useScrolled();
  const store = useTranslations("store");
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
  if (path === "/products")
    return (
      <>
        <a href="#main" className="skip">
          {t("skip")}
        </a>
        <CatalogDock />
      </>
    );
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
            <MenuLinks catalog={scrolled && catalog} />
          </nav>
          <div className="nav-actions">
            <ProductSearch />
            <Favourites />
            <CartLink />
            <Link href="/#login" className="icon-button" aria-label="ورود به حساب" title="ورود به حساب"><UserRound size={19}/></Link>
            <LanguageSwitcher />
            <MenuButton catalog={scrolled && catalog} />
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
        <Link href="/products">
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
    </>
  );
}

function MenuLinks({
  catalog,
  onClick,
}: {
  catalog: boolean;
  onClick?: () => void;
}) {
  const t = useTranslations("nav");
  const shop = useTranslations("shop");
  const path = usePathname();
  return [
    {
      href: pages.home,
      label: t("home"),
      active: path === "/" && !catalog,
    },
    {
      href: pages.catalog,
      label: t("catalog"),
      active: path === "/" && catalog,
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
      onClick={onClick}
    >
      {label}
    </Link>
  ));
}

export function MenuButton({
  catalog = false,
  standalone = false,
}: {
  catalog?: boolean;
  standalone?: boolean;
}) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton
        aria-label={t("menu")}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={standalone ? "catalog-menu" : "menu-toggle md:hidden!"}
        onClick={() => setOpen(true)}
      >
        {standalone ? (
          <svg
            width="26"
            height="24"
            viewBox="0 0 26 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M2 6h11M2 12h22M13 18h11" />
          </svg>
        ) : (
          <Menu strokeWidth={1.4} />
        )}
      </IconButton>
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
            <MenuLinks catalog={catalog} onClick={() => setOpen(false)} />
          </nav>
        </div>
      </Drawer>
    </>
  );
}

function CatalogDock() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <nav className="catalog-dock" aria-label={t("store.shortcuts")}>
        <Link href="/" className="icon-button" aria-label={t("nav.home")}>
          <House />
        </Link>
        <ProductSearch />
        <CartLink basket />
        <IconButton
          aria-label={t("store.personal")}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <UserRound />
        </IconButton>
      </nav>
      <Drawer
        label={t("store.personal")}
        open={open}
        onClose={close}
        closeLabel={t("nav.close")}
      >
        <div className="personal-panel">
          <h2 className="display">{t("store.personal")}</h2>
          <LanguageSwitcher />
          <SavedItems onClose={close} />
          <RecentlyViewed />
        </div>
      </Drawer>
    </>
  );
}
