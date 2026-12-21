"use client";
import { pushFilters, useLocationPart } from "@/shared/hooks/use-location";
import { useLocale, useTranslations, useFormatter } from "next-intl";
import { SlidersHorizontal } from "lucide-react";
import { ProductGrid, cuts } from "./catalog";
import { products } from "./data";

const sortOptions = ["default", "name", "fine", "coarse"] as const;
const leaves = ["virginia", "burley"] as const;

export function Listing() {
  const t = useTranslations(),
    fmt = useFormatter(),
    locale = useLocale();
  const params = new URLSearchParams(useLocationPart("search"));
  const cut = cuts.find(([c]) => c === params.get("cut"))?.[0];
  const leaf = leaves.find((l) => l === params.get("leaf"));
  const order = sortOptions.find((s) => s === params.get("sort")) ?? "default";
  function update(key: "cut" | "leaf" | "sort" | "reset", value = "") {
    const next = new URL(window.location.href);
    if (key === "reset") {
      for (const filter of ["cut", "leaf", "sort"])
        next.searchParams.delete(filter);
    } else if (!value || value === "default") next.searchParams.delete(key);
    else next.searchParams.set(key, value);
    pushFilters(next);
  }
  const items = products.filter(
    (p) => (!cut || cut === p.cut) && (!leaf || p.leaves.includes(leaf)),
  );
  const ranks = { fine: 1, medium: 2, coarse: 3 };
  if (order === "name")
    items.sort((a, b) =>
      t(`catalog.${a.id}.name`).localeCompare(
        t(`catalog.${b.id}.name`),
        locale,
      ),
    );
  if (order === "coarse" || order === "fine")
    items.sort(
      (a, b) => (ranks[a.cut] - ranks[b.cut]) * (order === "fine" ? 1 : -1),
    );
  return (
    <div className="listing">
      <aside className="filters">
        <h2>
          <SlidersHorizontal size={18} />
          {t("shop.filters")}
        </h2>
        <fieldset>
          <legend>{t("catalog.cut")}</legend>
          <label>
            <input
              type="radio"
              name="cut"
              checked={!cut}
              onChange={() => update("cut")}
            />
            {t("catalog.all")}
          </label>
          {cuts.map(([c, id]) => (
            <label key={c}>
              <input
                type="radio"
                name="cut"
                checked={cut === c}
                onChange={() => update("cut", c)}
              />
              {t(`catalog.${id}.cut`)}
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>{t("catalog.leaf")}</legend>
          <label>
            <input
              type="radio"
              name="leaf"
              checked={!leaf}
              onChange={() => update("leaf")}
            />
            {t("catalog.all")}
          </label>
          {leaves.map((l) => (
            <label key={l}>
              <input
                type="radio"
                name="leaf"
                checked={leaf === l}
                onChange={() => update("leaf", l)}
              />
              {t(
                l === "virginia" ? "catalog.ivory.leaf" : "catalog.garnet.leaf",
              )}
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
        {items.length ? (
          <ProductGrid items={items} />
        ) : (
          <p className="empty-list">{t("shop.empty")}</p>
        )}
        <p className="sample-note">{t("collection.sampleNote")}</p>
      </div>
    </div>
  );
}
