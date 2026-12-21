import type { Product, ProductId } from "@/entities/product";

export const products: readonly Product[] = [
  {
    id: "ivory",
    image: "/images/tobacco/ivory.webp",
    weightGrams: 50,
    sample: true,
  },
  {
    id: "onyx",
    image: "/images/tobacco/onyx.webp",
    weightGrams: 50,
    sample: true,
  },
  {
    id: "garnet",
    image: "/images/tobacco/garnet.webp",
    weightGrams: 50,
    sample: true,
  },
];

export const productPath = (id: ProductId) => `/products/${id}`;
