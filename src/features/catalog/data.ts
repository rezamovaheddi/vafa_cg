import type { Product, ProductId } from "@/entities/product";

// Keep the original three IDs for bookmarked URLs, favourites and saved carts.
// The supplied SQL has no product records. These are the preview prices in toman.
export const products: readonly Product[] = [
  {
    id: "ivory",
    category: "tobacco",
    image: "/images/tobacco/vafa-sepid-front.webp",
    priceToman: 340000,
    gallery: [
      "/images/tobacco/vafa-sepid-angle.webp",
      "/images/tobacco/vafa-sepid-flat.webp",
    ],
  },
  {
    id: "onyx",
    category: "tobacco",
    image: "/images/tobacco/vafa-siah-front.webp",
    priceToman: 420000,
    gallery: [
      "/images/tobacco/vafa-siah-angle.webp",
      "/images/tobacco/vafa-siah-flat.webp",
    ],
  },
  {
    id: "garnet",
    category: "tobacco",
    image: "/images/tobacco/vafa-kahar-front.webp",
    priceToman: 390000,
    gallery: [
      "/images/tobacco/vafa-kahar-angle.webp",
      "/images/tobacco/vafa-kahar-flat.webp",
    ],
  },
  {
    id: "special",
    category: "tobacco",
    image: "/images/tobacco/vafa-vizhe.webp",
    priceToman: 460000,
  },
  {
    id: "classic",
    category: "papers",
    image: "/images/tobacco/gizeh-classic.webp",
    priceToman: 85000,
  },
  {
    id: "blue",
    category: "papers",
    image: "/images/tobacco/gizeh-original-blue.webp",
    priceToman: 95000,
  },
  {
    id: "red",
    category: "papers",
    image: "/images/tobacco/gizeh-fine-red.webp",
    priceToman: 95000,
  },
  {
    id: "green",
    category: "papers",
    image: "/images/tobacco/gizeh-super-fine-green.webp",
    priceToman: 105000,
  },
  {
    id: "regular",
    category: "filters",
    image: "/images/tobacco/smoking-filters-100-regular.webp",
    priceToman: 125000,
  },
  {
    id: "slim",
    category: "filters",
    image: "/images/tobacco/smoking-filters-120-slim.webp",
    priceToman: 140000,
  },
  {
    id: "roller",
    category: "tools",
    image: "/images/tobacco/rolling-machine.webp",
    priceToman: 285000,
  },
];

export const featured = products.filter((item) => item.gallery);
export const arrivals = products.filter((item) =>
  ["special", "classic", "blue", "red"].includes(item.id),
);
export const accessories = products.filter(
  (item) => !featured.includes(item) && !arrivals.includes(item),
);
export const productPath = (id: ProductId) => `/products/${id}`;
