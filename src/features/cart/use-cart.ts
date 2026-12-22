"use client";
import { useSyncExternalStore } from "react";
import type { ProductId } from "@/entities/product";
import { products } from "@/features/catalog/data";

const key = "vafa.cart";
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

type Counts = Partial<Record<ProductId, number>>;
export const maxQuantity = 99;
function read(raw: string): Counts {
  const counts: Counts = {};
  try {
    const data = JSON.parse(raw || "{}");
    for (const { id } of products) {
      const n = data?.[id];
      if (Number.isInteger(n) && n > 0 && n <= maxQuantity) counts[id] = n;
    }
  } catch {
    // Ignore damaged local data.
  }
  return counts;
}

function write(counts: Counts) {
  const value = JSON.stringify(counts);
  try {
    if (Object.keys(counts).length) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    fallback = undefined;
  } catch {
    fallback = value;
  }
  window.dispatchEvent(new Event(key));
}

export function changeQuantity(id: ProductId, delta: number) {
  const counts = read(snapshot());
  const quantity = Math.min(maxQuantity, (counts[id] ?? 0) + delta);
  if (quantity > 0) counts[id] = quantity;
  else delete counts[id];
  write(counts);
}

export function clearCart() {
  write({});
}

export function useCart() {
  const counts = read(useSyncExternalStore(subscribe, snapshot, () => ""));
  const lines = products.flatMap((item) => {
    const quantity = counts[item.id];
    return quantity
      ? [{ item, quantity, amount: item.priceToman * quantity }]
      : [];
  });
  return {
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal: lines.reduce((sum, line) => sum + line.amount, 0),
  };
}
