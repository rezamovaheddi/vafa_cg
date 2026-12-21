"use client";
import { BookOpen, LayoutGrid } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLocationPart } from "@/shared/hooks/use-location";
import { Catalog } from "../catalog/catalog";
import { FieldGuide } from "./field-guide";

export function CatalogSwitch() {
  const t = useTranslations();
  const reading = useLocationPart("hash") === "#guide";
  return (
    <div id="catalog">
      <div id="guide" />
      <nav className="catalog-switch" aria-label={t("store.showcase")}>
        <a href="#catalog" aria-current={!reading ? "location" : undefined}>
          <LayoutGrid size={16} />
          {t("nav.catalog")}
        </a>
        <a href="#guide" aria-current={reading ? "location" : undefined}>
          <BookOpen size={17} />
          {t("store.book")}
        </a>
      </nav>
      <div hidden={reading}>
        <Catalog />
      </div>
      <div hidden={!reading}>
        <FieldGuide />
      </div>
    </div>
  );
}
