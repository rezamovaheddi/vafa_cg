"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Menu,
  BookOpen,
  LayoutGrid,
  ArrowLeftRight,
  House,
  Leaf,
} from "lucide-react";
import { Link, usePathname } from "@/config/routing";
import { IconButton } from "@/shared/ui";
import { Drawer } from "@/shared/ui/dialog";
import { pages, type Page } from "@/shared/constants/brand";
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
  const links = (Object.keys(pages) as Page[]).map((key) => {
    const active =
      (path === "/" && scrolled && catalog) || path.startsWith("/products/")
        ? key === "catalog"
        : pages[key] === path;
    return (
      <Link
        key={key}
        href={pages[key]}
        aria-current={active ? "location" : undefined}
        onClick={() => setOpen(false)}
      >
        {t(key)}
      </Link>
    );
  });
  return (
    <>
      <a href="#main" className="skip">
        {t("skip")}
      </a>
      <header className="site-header" data-scrolled={scrolled || path !== "/"}>
        <div className="glass-bar shell">
          <Brand />
          <nav
            aria-label={t("menu")}
            className="desktop-nav label hidden md:flex gap-[3vw]"
          >
            {links}
          </nav>
          <div className="nav-actions">
            <ProductSearch />
            <Favourites />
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
        data-visible={scrolled || path !== "/"}
      >
        <Link href="/">
          <House />
          {t("home")}
        </Link>
        <Link href={pages.catalog}>
          <LayoutGrid />
          {t("catalog")}
        </Link>
        <Link href="/#guide">
          <BookOpen />
          {store("book")}
        </Link>
        <Link href={pages.collection}>
          <ArrowLeftRight />
          {t("collection")}
        </Link>
        <Link href={pages.about}>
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
