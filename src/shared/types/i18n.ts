import type { routing } from "@/config/routing";
import type messages from "@/messages/en.json";
export type Locale = (typeof routing.locales)[number];
export type PageProps = { params: Promise<{ locale: Locale }> };
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
