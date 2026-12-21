import { useSyncExternalStore } from "react";
function subscribe(update: () => void) {
  window.addEventListener("scroll", update, { passive: true });
  return () => window.removeEventListener("scroll", update);
}
export function useScrolled() {
  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > 40,
    () => false,
  );
}
