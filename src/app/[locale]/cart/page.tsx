import { getTranslations, setRequestLocale } from "next-intl/server";
import { Checkout } from "@/features/cart/checkout";
import type { PageProps } from "@/shared/types/i18n";

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return {
    title: t("cart.bag") + " | " + t("brand.name"),
    robots: { index: false },
  };
}

export default async function CartPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Checkout />;
}
