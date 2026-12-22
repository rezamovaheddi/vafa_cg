import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import type { Locale } from "@/shared/types/i18n";
import { pages, type Page } from "../constants/brand";
export async function pageMetadata(
  locale: Locale,
  page: Exclude<Page, "catalog">,
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "metadata" });
  const path = pages[page] === "/" ? "" : pages[page];
  return localizedMetadata(locale, path, t(page), t(`${page}Description`));
}
export function localizedMetadata(
  locale: Locale,
  path: string,
  title: string,
  description: string,
  image = "/images/tobacco/hero-tobacco-classic.webp",
): Metadata {
  const url = (lang: Locale) => `/${lang}${path}`;
  return {
    title,
    description,
    alternates: {
      canonical: url(locale),
      languages: { en: url("en"), fa: url("fa") },
    },
    openGraph: {
      title,
      description,
      locale: locale === "fa" ? "fa_IR" : "en_US",
      images: [image],
    },
  };
}
