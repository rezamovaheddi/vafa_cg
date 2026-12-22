export const contactEmail = "info@vafacigar.com";
export const phone = "09305485308";
export const whatsapp = "https://wa.me/98" + phone.slice(1);
export const pages = {
  home: "/",
  catalog: "/#catalog",
  collection: "/collection",
  about: "/about",
} as const;
export type Page = keyof typeof pages;
