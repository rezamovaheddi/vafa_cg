export type ProductId = "ivory" | "onyx" | "garnet";
export interface Product {
  id: ProductId;
  image: string;
  cut: "fine" | "medium" | "coarse";
  leaves: readonly ("virginia" | "burley")[];
  weightGrams: number;
  priceToman: number;
  sample: boolean;
}
