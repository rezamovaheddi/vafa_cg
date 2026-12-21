export type ProductId = "ivory" | "onyx" | "garnet";
export interface Product {
  id: ProductId;
  image: string;
  cut: "fine" | "medium" | "coarse";
  weightGrams: number;
  sample: boolean;
}
