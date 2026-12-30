"use client";
import Image from "next/image";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  Heart,
  House,
  LayoutDashboard,
  MapPin,
  Menu,
  Package,
  Plus,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";
import { Link } from "@/config/routing";
import { Mark } from "@/shared/components/mark";
import { Drawer } from "@/shared/ui/dialog";
import { LanguageSwitcher } from "@/features/localization/language-switcher";
import { ProductArt } from "@/features/catalog/art";
import { products, productPath } from "@/features/catalog/data";
import { useSaved } from "@/features/saved/use-saved";
import { SaveProduct } from "@/features/saved/favourites";
import type { Product } from "@/entities/product";
import { useAccount, changeQuantity, samplePrices, cartLines } from "./store";
import { EmptyPanel } from "./empty-panel";
import { CartView, OrdersView, DeliveryForm } from "./purchases";

const navigation = [
  { id: "overview", icon: LayoutDashboard },
  { id: "cart", icon: ShoppingBag },
  { id: "orders", icon: Package },
  { id: "saved", icon: Heart },
  { id: "delivery", icon: MapPin },
] as const;
const route = (id: string) =>
  id === "overview" ? "/account" : "/account?view=" + id;

function FeatureBanner() {
  const t = useTranslations("account");
  const [index, select] = useState(0);
  const slides = [
    {
      image: "collection",
      title: "collection",
      sub: "collectionSub",
      link: "browse",
      href: "/products",
      label: "The Vafa Collection",
    },
    {
      image: "signature",
      title: "onyx",
      sub: "onyxSub",
      link: "details",
      href: "/products/onyx",
      label: "Vafa Onyx",
    },
    {
      image: "craft",
      title: "craft",
      sub: "craftSub",
      link: "story",
      href: "/about",
      label: "Vafa Craft",
    },
  ] as const;
  const slide = slides[index];
  return (
    <section className="account-banner" aria-label={t("featured")}>
      <div className={"banner-image banner-" + slide.image}>
        <Image
          key={slide.image}
          src={"/images/tobacco/" + slide.image + ".webp"}
          alt=""
          fill
          sizes="(max-width: 720px) 100vw, 55vw"
          priority
        />
      </div>
      <div className="banner-copy">
        <span className="banner-kicker" lang="en" dir="ltr">
          {slide.label}
        </span>
        <h2>{t(slide.title)}</h2>
        <p>{t(slide.sub)}</p>
        <Link href={slide.href}>
          {t(slide.link)}
          <ArrowRight className="forward" size={15} />
        </Link>
      </div>
      <div className="banner-pagination">
        {slides.map((s, i) => (
          <button
            key={s.image}
            aria-label={t("slide", { number: i + 1 })}
            aria-pressed={i === index}
            onClick={() => select(i)}
          />
        ))}
      </div>
    </section>
  );
}
function ProductTiles({ items }: { items: readonly Product[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const { cart } = useAccount();
  const [notice, setNotice] = useState("");
  return (
    <>
      <div className="account-products">
        {items.map((p) => (
          <article key={p.id} className="account-product">
            <div className={"account-photo photo-" + p.id}>
              <Link
                href={productPath(p.id)}
                aria-label={t(`catalog.${p.id}.name`)}
              >
                <ProductArt item={p} />
              </Link>
              <SaveProduct id={p.id} />
            </div>
            <div className="card-content">
              <small>
                {t(`catalog.${p.id}.cut`)} <span>·</span>{" "}
                {t("catalog.grams", {
                  value: p.weightGrams.toLocaleString(locale),
                })}
              </small>
              <h3>
                <Link href={productPath(p.id)}>
                  {t("catalog.title", { name: t(`catalog.${p.id}.name`) })}
                </Link>
              </h3>
              <div className="tile-base">
                <span>
                  {t("account.money", {
                    amount: samplePrices[p.id].toLocaleString(locale),
                  })}
                </span>
                <button
                  aria-label={t("account.addNamed", {
                    name: t(`catalog.${p.id}.name`),
                  })}
                  disabled={(cart[p.id] ?? 0) >= 99}
                  onClick={async () => {
                    await changeQuantity(p.id, 1);
                    setNotice(
                      t("account.added", {
                        name: t(`catalog.${p.id}.name`),
                      }),
                    );
                  }}
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {notice && (
        <div className="account-toast" role="status">
          <Check size={16} />
          {notice}
          <Link href={route("cart")}>{t("account.cart")}</Link>
          <button onClick={() => setNotice("")} aria-label={t("nav.close")}>
            <X size={15} />
          </button>
        </div>
      )}
    </>
  );
}
export function Dashboard() {
  const t = useTranslations("account"),
    all = useTranslations(),
    locale = useLocale();
  const requested = useSearchParams().get("view");
  const view =
    navigation.find((item) => item.id === requested)?.id ?? "overview";
  const { cart, orders, delivery } = useAccount();
  const { items } = useSaved();
  const [menu, setMenu] = useState(false);
  const counts = {
    cart: cartLines(cart).reduce((sum, line) => sum + line.quantity, 0),
    orders: orders.length,
    saved: items.length,
  };
  const sidebar = (
    <>
      <Link href="/" className="account-brand">
        <Mark />
        <span>
          <b>{all("brand.name")}</b>
          <small lang="en" dir="ltr">
            VAFA CIGAR
          </small>
        </span>
      </Link>
      <div className="side-label">{t("workspace")}</div>
      <nav aria-label={t("title")}>
        {navigation.map(({ id, icon: Icon }) => (
          <Link
            className="side-link"
            key={id}
            href={route(id)}
            aria-current={id === view ? "page" : undefined}
            onClick={() => setMenu(false)}
          >
            <Icon size={19} />
            {t(id)}
            {id === "cart" && counts.cart > 0 && (
              <small>{counts.cart.toLocaleString(locale)}</small>
            )}
          </Link>
        ))}
      </nav>
      <div className="side-store">
        <Link className="side-link" href="/products">
          <Store size={19} />
          {t("backShop")}
          <ArrowUpRight size={14} />
        </Link>
      </div>
    </>
  );
  const Chevron = locale === "fa" ? ChevronLeft : ChevronRight;
  return (
    <div className="account-app">
      <a className="skip" href="#account-content">
        {all("nav.skip")}
      </a>
      <aside className="account-side">{sidebar}</aside>
      <Drawer
        open={menu}
        onClose={() => setMenu(false)}
        label={t("title")}
        closeLabel={all("nav.close")}
      >
        <div className="account-mobile-menu">{sidebar}</div>
      </Drawer>
      <div className="account-workspace">
        <header className="account-top">
          <div className="crumb">
            <button
              className="mobile-menu-button"
              onClick={() => setMenu(true)}
              aria-label={all("nav.menu")}
            >
              <Menu size={21} />
            </button>
            <House size={16} />
            <span>{t("title")}</span>
            <Chevron size={14} />
            <strong>{t(view)}</strong>
          </div>
          <div className="top-tools">
            <LanguageSwitcher />
            <Link
              href={route("delivery")}
              className="profile-link"
              aria-label={t("delivery")}
            >
              <CircleUserRound size={23} />
            </Link>
          </div>
        </header>
        <section id="account-content" tabIndex={-1} className="account-content">
          <div className="page-heading">
            <div>
              <h1>{t(view)}</h1>
              <p>
                {view === "overview" && delivery.name
                  ? t("greeting", { name: delivery.name })
                  : t(`${view}Intro`)}
              </p>
            </div>
            <span className="account-date">
              <CalendarDays size={16} />
              {new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              }).format(new Date())}
            </span>
          </div>
          {view === "overview" && (
            <>
              <FeatureBanner />
              <div className="account-stats">
                {navigation
                  .filter(
                    (i) =>
                      i.id === "orders" || i.id === "cart" || i.id === "saved",
                  )
                  .map(({ id, icon: Icon }) => (
                    <Link
                      key={id}
                      href={route(id)}
                      className={"account-stat stat-" + id}
                    >
                      <span className="stat-icon">
                        <Icon size={22} />
                      </span>
                      <div>
                        <small>{t(id)}</small>
                        <b>{counts[id].toLocaleString(locale)}</b>
                      </div>
                      <Chevron size={15} />
                    </Link>
                  ))}
              </div>
              <div className="section-heading">
                <h2>{t("productShelf")}</h2>
                <Link href="/products">
                  {t("allProducts")}
                  <ArrowRight className="forward" size={15} />
                </Link>
              </div>
              <ProductTiles items={products} />
              <p className="sample-prices">{t("samplePrices")}</p>
              <div className="section-heading">
                <h2>{t("recentOrders")}</h2>
                {orders.length > 0 && (
                  <Link href={route("orders")}>
                    {t("allOrders")}
                    <ArrowRight className="forward" size={15} />
                  </Link>
                )}
              </div>
              <OrdersView limit={2} />
            </>
          )}
          {view === "cart" && <CartView />}
          {view === "orders" && <OrdersView />}
          {view === "saved" &&
            (items.length ? (
              <>
                <ProductTiles items={items} />
                <p className="sample-prices">{t("samplePrices")}</p>
              </>
            ) : (
              <EmptyPanel icon={Heart} text={all("saved.empty")} />
            ))}
          {view === "delivery" && <DeliveryForm />}
          <p className="account-footnote">{all("footer.notice")}</p>
        </section>
      </div>
    </div>
  );
}
