import { useTranslations } from "next-intl";
import { Link } from "@/config/routing";
import { Reveal } from "@/shared/components/reveal";
import { Card, Typography } from "@/shared/ui";
import { SaveProduct } from "@/features/saved/favourites";
import { Money } from "@/features/cart/actions";
import { arrivals, accessories, productPath, featured } from "./data";
import { QuickView } from "./quick-view";
import { ProductArt } from "./art";
import type { Product } from "@/entities/product";

export function Catalog() {
  const t = useTranslations();
  const sections = [
    { id: "catalog", title: t("nav.catalog"), items: featured },
    {
      id: "new-arrivals",
      title: t("home.latest"),
      items: arrivals,
    },
    {
      id: "limited-collections",
      title: t("home.offers"),
      items: accessories,
    },
  ];
  return sections.map(({ id, title, items }) => (
    <section key={id} id={id} className="home-collection">
      <div className="section-header">
        <Typography>{title}</Typography>
        <Link href="/products">{t("shop.browse")}</Link>
      </div>
      {id === "catalog" && (
        <p className="sample-note">{t("catalog.sampleNote")}</p>
      )}
      <Reveal>
        <ProductGrid items={items} />
      </Reveal>
    </section>
  ));
}

export function ProductGrid({
  items,
  shop = false,
}: {
  items: readonly Product[];
  shop?: boolean;
}) {
  const t = useTranslations("catalog");
  return (
    <div className="catalog-grid" aria-live="polite">
      {items.map((item) => {
        const name = t(`${item.id}.name`);
        return (
          <Card className="product-card" key={item.id}>
            <Link
              href={productPath(item.id)}
              className="product-link"
              aria-label={name}
            >
              <ProductArt item={item} shop={shop} />
              <Typography as={shop ? "h2" : "h3"}>{name}</Typography>
            </Link>
            <div className="card-bottom">
              <Money amount={item.priceToman} />
              <QuickView item={item} compact={shop} />
              <SaveProduct id={item.id} />
            </div>
          </Card>
        );
      })}
    </div>
  );
}
