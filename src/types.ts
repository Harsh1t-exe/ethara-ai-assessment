export interface Product {
  id: number;
  sku: string;
  name: string;
  description: string | null;
  price: number; // in cents
  stock: number;
  createdAt?: string;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  createdAt?: string;
}

export interface Order {
  id: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  orderDate: string;
  status: 'processing' | 'completed' | 'cancelled';
  totalPrice: number; // in cents
  createdAt?: string;
  items?: OrderItemDetail[];
}

export interface OrderItemDetail {
  id: number;
  productId: number;
  productName: string;
  productSku: string;
  quantity: number;
  pricePerUnit: number; // in cents
}
