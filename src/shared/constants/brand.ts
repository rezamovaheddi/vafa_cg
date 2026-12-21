export const contactEmail = "hello@vafacigar.example";
export const pages = {
  home: "/",
  catalog: "/#catalog",
  collection: "/collection",
  about: "/about",
} as const;
export type Page = keyof typeof pages;
