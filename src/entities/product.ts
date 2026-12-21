export type ProductId = "ivory" | "onyx" | "garnet";
export interface Product {
  id: ProductId;
  image: string;
  weightGrams: number;
  sample: boolean;
}
