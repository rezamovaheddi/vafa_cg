"use client";
import { pushFilters, useLocationPart } from "@/shared/hooks/use-location";
import { useLocale, useTranslations, useFormatter } from "next-intl";
import { categories } from "@/entities/product";
import { ProductGrid } from "./catalog";
import { products } from "./data";

const sortOptions = ["default", "name", "cheap", "expensive"] as const;

export function Listing() {
  const t = useTranslations(),
    fmt = useFormatter(),
    locale = useLocale();
  const params = new URLSearchParams(useLocationPart("search"));
  const category = categories.find((c) => c === params.get("category"));
  const order = sortOptions.find((s) => s === params.get("sort")) ?? "default";
  function update(key: "category" | "sort" | "reset", value = "") {
    const next = new URL(window.location.href);
    if (key === "reset") {
      next.searchParams.delete("category");
      next.searchParams.delete("sort");
    } else if (!value || value === "default") next.searchParams.delete(key);
    else next.searchParams.set(key, value);
    pushFilters(next);
  }
  const items = products.filter((p) => !category || p.category === category);
  if (order === "name")
    items.sort((a, b) =>
      t(`catalog.${a.id}.name`).localeCompare(
        t(`catalog.${b.id}.name`),
        locale,
      ),
    );
  if (order === "cheap" || order === "expensive")
    items.sort(
      (a, b) => (a.priceToman - b.priceToman) * (order === "cheap" ? 1 : -1),
    );
  return (
    <div className="listing">
      <aside className="filters">
        <fieldset>
          <legend>{t("catalog.category")}</legend>
          {(["", ...categories] as const).map((value) => (
            <label key={value}>
              <input
                type="radio"
                name="category"
                checked={(category ?? "") === value}
                onChange={() => update("category", value)}
              />
              {value ? t(`catalog.categories.${value}`) : t("catalog.all")}
            </label>
          ))}
        </fieldset>
        <button type="button" onClick={() => update("reset")}>
          {t("shop.clear")}
        </button>
      </aside>
      <div>
        <div className="result-bar">
          <span role="status">
            {t("shop.total", {
              count: fmt.number(items.length),
              total: fmt.number(products.length),
            })}
          </span>
          <label>
            {t("shop.sort")}
            <select
              value={order}
              onChange={(e) => update("sort", e.target.value)}
            >
              {sortOptions.map((o) => (
                <option key={o} value={o}>
                  {t(`shop.${o}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <ProductGrid items={items} />
      </div>
    </div>
  );
}
