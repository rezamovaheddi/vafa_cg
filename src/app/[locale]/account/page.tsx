import { getTranslations, setRequestLocale } from "next-intl/server";
import { Dashboard } from "@/features/account/dashboard";
import { localizedMetadata } from "@/shared/lib/metadata";
import type { PageProps } from "@/shared/types/i18n";
import "@/shared/styles/account.css";

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return {
    ...localizedMetadata(locale, "/account", t("title"), t("intro")),
    robots: { index: false },
  };
}
export default async function AccountPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Dashboard />;
}
