"use client";
import { ChevronDown, Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { routing, usePathname, useRouter } from "@/config/routing";
import type { Locale } from "@/shared/types/i18n";
export function LanguageSwitcher() {
  const locale = useLocale(),
    t = useTranslations("nav"),
    pathname = usePathname(),
    router = useRouter();
  return (
    <label className="language flex items-center gap-2 relative h-11">
      <Globe size={18} strokeWidth={1.4} />
      <span className="label">{t("active")}</span>
      <ChevronDown size={14} />
      <select
        className="absolute inset-0 w-full opacity-0 cursor-pointer"
        value={locale}
        aria-label={t("language")}
        onChange={(event) => {
          router.replace(
            pathname + window.location.search + window.location.hash,
            { locale: event.target.value as Locale, scroll: false },
          );
        }}
      >
        {routing.locales.map((item) => (
          <option key={item} value={item} lang={item}>
            {t(item)}
          </option>
        ))}
      </select>
    </label>
  );
}
