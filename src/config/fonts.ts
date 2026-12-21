import localFont from "next/font/local";
const display = localFont({
  src: "../../public/fonts/cormorant-garamond.woff2",
  weight: "300 700",
  variable: "--cormorant",
  display: "swap",
});
const sans = localFont({
  src: "../../public/fonts/manrope.woff2",
  weight: "200 800",
  variable: "--manrope",
  display: "swap",
});
const persian = localFont({
  src: "../../public/fonts/estedad.woff2",
  weight: "100 900",
  variable: "--estedad",
  display: "swap",
});
const body = localFont({
  src: "../../public/fonts/vazirmatn.woff2",
  weight: "100 900",
  variable: "--vazirmatn",
  display: "swap",
  preload: false,
});
export const fonts = [display, sans, persian, body]
  .map((font) => font.variable)
  .join(" ");
