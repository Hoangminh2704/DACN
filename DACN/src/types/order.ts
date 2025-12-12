// Order Types

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPING"
  | "COMPLETED"
  | "CANCELLED";

export interface OrderItem {
  id: number;
  productId: number | null;
  productName: string;
  price: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
  product?: {
    id: number;
    productName: string;
    imageUrl: string | null;
    price: number;
    brand?: string;
    category?: string;
  };
}

export interface OrderStore {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  bannerUrl?: string | null;
  description?: string | null;
}

export interface Order {
  id: string;
  storeId: string;
  customerId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  address?: string | null;
  total: number;
  status: OrderStatus;
  createdAt: string;
  store?: OrderStore;
  items: OrderItem[];
}

export interface MyOrdersResponse {
  success: boolean;
  count: number;
  orders: Order[];
  error?: string;
}

export interface OrderDetailResponse {
  success: boolean;
  order: Order;
  error?: string;
}

export interface CancelOrderResponse {
  success: boolean;
  message: string;
  order: Order;
  error?: string;
}
