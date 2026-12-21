"use client";
import { useEffect, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import type { ProductId } from "@/entities/product";
import { Container, Typography } from "@/shared/ui";
import { products } from "../catalog/data";
import { ProductStrip } from "./product-strip";

const key = "vafa.recent";
function read() {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}
function write(value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    window.dispatchEvent(new Event(key));
  } catch {
    /* History is optional when storage is disabled. */
  }
}
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}
export function RecordVisit({ id }: { id: ProductId }) {
  useEffect(() => {
    const ids = new Set([id, ...read().split(",").filter(Boolean)]);
    write([...ids].slice(0, products.length).join(","));
  }, [id]);
  return null;
}
export function RecentlyViewed() {
  const t = useTranslations("store");
  const recent = useSyncExternalStore(subscribe, read, () => "");
  const items = recent
    .split(",")
    .flatMap((id) => products.filter((item) => item.id === id));
  if (!items.length) return null;
  return (
    <Container>
      <section className="recent">
        <div>
          <Typography>{t("recent")}</Typography>
          <button type="button" onClick={() => write("")}>
            {t("clear")}
          </button>
        </div>
        <ProductStrip items={items} />
      </section>
    </Container>
  );
}
