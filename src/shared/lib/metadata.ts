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
  const url = (lang: Locale) => `/${lang}${path}`;
  return {
    title: t(page),
    description: t(`${page}Description`),
    alternates: {
      canonical: url(locale),
      languages: { en: url("en"), fa: url("fa") },
    },
    openGraph: {
      title: t(page),
      description: t(`${page}Description`),
      locale: locale === "fa" ? "fa_IR" : "en_US",
      images: ["/images/signature.webp"],
    },
  };
}
