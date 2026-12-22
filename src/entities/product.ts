export type ProductId =
  | "ivory"
  | "onyx"
  | "garnet"
  | "special"
  | "classic"
  | "blue"
  | "red"
  | "green"
  | "regular"
  | "slim"
  | "roller";
export const categories = ["tobacco", "papers", "filters", "tools"] as const;
export interface Product {
  id: ProductId;
  category: (typeof categories)[number];
  image: string;
  gallery?: readonly string[];
  priceToman: number;
}
