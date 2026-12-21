"use client";
import { useSyncExternalStore } from "react";
import { products } from "@/features/catalog/data";
import type { ProductId } from "@/entities/product";

const key = "vafa.favourites";
let fallback: string | undefined;
function snapshot() {
  try {
    return fallback ?? localStorage.getItem(key) ?? "";
  } catch {
    return fallback ?? "";
  }
}
function subscribe(update: () => void) {
  window.addEventListener(key, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(key, update);
    window.removeEventListener("storage", update);
  };
}
function toggle(id: ProductId) {
  const ids = new Set(snapshot().split(",").filter(Boolean));
  if (ids.has(id)) ids.delete(id);
  else ids.add(id);
  const value = Array.from(ids).join(",");
  try {
    localStorage.setItem(key, value);
    fallback = undefined;
  } catch {
    fallback = value;
  }
  window.dispatchEvent(new Event(key));
}
export function useSaved() {
  const ids = useSyncExternalStore(subscribe, snapshot, () => "").split(",");
  return { items: products.filter((item) => ids.includes(item.id)), toggle };
}
