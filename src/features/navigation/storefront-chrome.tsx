"use client";
import { usePathname } from "@/config/routing";
import type { ReactNode } from "react";

export function StorefrontChrome({ children }: { children: ReactNode }) {
  return usePathname() === "/account" ? null : children;
}
