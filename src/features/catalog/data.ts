import type { Product, ProductId } from "@/entities/product";

export const products: readonly Product[] = [
  {
    id: "ivory",
    priceToman: 395000,
    cut: "fine",
    leaves: ["virginia"],
    image: "/images/tobacco/ivory.webp",
    weightGrams: 50,
    sample: true,
  },
  {
    id: "onyx",
    priceToman: 425000,
    cut: "medium",
    leaves: ["virginia", "burley"],
    image: "/images/tobacco/onyx.webp",
    weightGrams: 50,
    sample: true,
  },
  {
    id: "garnet",
    priceToman: 450000,
    cut: "coarse",
    leaves: ["burley"],
    image: "/images/tobacco/garnet.webp",
    weightGrams: 50,
    sample: true,
  },
];

export const productPath = (id: ProductId) => `/products/${id}`;
