"use client";
import { useSyncExternalStore } from "react";

// Keep both native page anchors and Next.js history entries in sync.
const changed = "vafa:location";
function subscribe(update: () => void) {
  const navigation =
    "navigation" in window ? (window.navigation as EventTarget) : undefined;
  navigation?.addEventListener("currententrychange", update);
  window.addEventListener("hashchange", update);
  window.addEventListener("popstate", update);
  window.addEventListener(changed, update);
  return () => {
    navigation?.removeEventListener("currententrychange", update);
    window.removeEventListener("hashchange", update);
    window.removeEventListener("popstate", update);
    window.removeEventListener(changed, update);
  };
}
export function useLocationPart(part: "hash" | "search") {
  return useSyncExternalStore(
    subscribe,
    () => window.location[part],
    () => "",
  );
}
export function pushFilters(next: URL) {
  window.history.pushState(null, "", next);
  window.dispatchEvent(new Event(changed));
}
