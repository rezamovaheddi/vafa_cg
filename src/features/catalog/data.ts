import type { Product, ProductId } from "@/entities/product";

export const products: readonly Product[] = [
  {
    id: "ivory",
    cut: "fine",
    leaves: ["virginia"],
    image: "/images/tobacco/ivory.webp",
    weightGrams: 50,
    sample: true,
  },
  {
    id: "onyx",
    cut: "medium",
    leaves: ["virginia", "burley"],
    image: "/images/tobacco/onyx.webp",
    weightGrams: 50,
    sample: true,
  },
  {
    id: "garnet",
    cut: "coarse",
    leaves: ["burley"],
    image: "/images/tobacco/garnet.webp",
    weightGrams: 50,
    sample: true,
  },
];

export const productPath = (id: ProductId) => `/products/${id}`;
