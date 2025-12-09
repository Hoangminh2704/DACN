export interface ProductType {
  id: number;
  name: string;
  sku: string;
  category: string;
  price: number;
  stockStatus: "In Stock" | "Out of Stock" | "Pre-order";
  image: string;
  productName: string;
  productType: string;
  imageUrl: string;
  oldPrice: number;
  state: string;
  discount?: string;
  description?: string;
  brand: string;
  color: string[];
  quantity: number;
}
