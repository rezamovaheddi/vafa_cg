"use client";
import { useMemo, useSyncExternalStore } from "react";
import { products } from "@/features/catalog/data";
import type { ProductId } from "@/entities/product";

export const samplePrices: Record<ProductId, number> = {
  ivory: 320000,
  onyx: 380000,
  garnet: 350000,
};
export type Cart = Partial<Record<ProductId, number>>;
export type Delivery = { name: string; address: string };
export type Order = {
  id: string;
  date: string;
  lines: { id: ProductId; quantity: number; price: number }[];
  delivery: Delivery;
};
type Account = { cart: Cart; orders: Order[]; delivery: Delivery };
const key = "vafa.customer.v1";
const initial: Account = {
  cart: {},
  orders: [],
  delivery: { name: "", address: "" },
};
let memory: string | null = null;
function snapshot() {
  try {
    return memory ?? localStorage.getItem(key) ?? "";
  } catch {
    return memory ?? "";
  }
}
function parse(raw: string): Account {
  if (!raw) return initial;
  try {
    const value = JSON.parse(raw);
    if (
      !value.cart ||
      !Array.isArray(value.orders) ||
      typeof value.delivery?.name !== "string" ||
      typeof value.delivery?.address !== "string"
    )
      return initial;
    return value;
  } catch {
    return initial;
  }
}
function subscribe(fn: () => void) {
  window.addEventListener(key, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(key, fn);
    window.removeEventListener("storage", fn);
  };
}
export function useAccount() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  return useMemo(() => parse(raw), [raw]);
}
function update(change: (state: Account) => Account) {
  function write() {
    const value = JSON.stringify(change(parse(snapshot())));
    try {
      localStorage.setItem(key, value);
      memory = null;
    } catch {
      memory = value;
    }
    window.dispatchEvent(new Event(key));
  }
  if (navigator.locks) return navigator.locks.request(key, write);
  write();
  return Promise.resolve();
}
export function cartLines(cart: Cart) {
  return products
    .filter((p) => (cart[p.id] ?? 0) > 0)
    .map((p) => ({
      id: p.id,
      price: samplePrices[p.id],
      quantity: cart[p.id]!,
    }));
}
export function changeQuantity(id: ProductId, delta: number) {
  return update((state) => {
    const quantity = Math.min(99, Math.max(0, (state.cart[id] ?? 0) + delta));
    const cart = { ...state.cart };
    if (quantity) cart[id] = quantity;
    else delete cart[id];
    return { ...state, cart };
  });
}
export function saveDelivery(delivery: Delivery) {
  return update((state) => ({ ...state, delivery }));
}
export async function placeOrder(reviewedCart: Cart, delivery: Delivery) {
  let placed = false;
  await update((state) => {
    const lines = cartLines(state.cart);
    if (
      !lines.length ||
      products.some(({ id }) => state.cart[id] !== reviewedCart[id])
    )
      return state;
    const order = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      lines,
      delivery,
    };
    placed = true;
    return { delivery, cart: {}, orders: [order, ...state.orders] };
  });
  return placed;
}
