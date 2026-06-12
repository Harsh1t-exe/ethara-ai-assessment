import { Product, Customer, Order } from '../types.ts';

const API_BASE = '/api';

async function fetchWithAuth(url: string, token: string | null, options: RequestInit = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  return data;
}

export const api = {
  // Products
  async getProducts(token: string | null): Promise<Product[]> {
    return fetchWithAuth('/products', token);
  },

  async getProduct(token: string | null, id: number): Promise<Product> {
    return fetchWithAuth(`/products/${id}`, token);
  },

  async createProduct(token: string | null, data: Partial<Product>): Promise<Product> {
    return fetchWithAuth('/products', token, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateProduct(token: string | null, id: number, data: Partial<Product>): Promise<Product> {
    return fetchWithAuth(`/products/${id}`, token, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteProduct(token: string | null, id: number): Promise<{ success: boolean; message: string }> {
    return fetchWithAuth(`/products/${id}`, token, {
      method: 'DELETE',
    });
  },

  // Customers
  async getCustomers(token: string | null): Promise<Customer[]> {
    return fetchWithAuth('/customers', token);
  },

  async getCustomer(token: string | null, id: number): Promise<Customer> {
    return fetchWithAuth(`/customers/${id}`, token);
  },

  async createCustomer(token: string | null, data: Partial<Customer>): Promise<Customer> {
    return fetchWithAuth('/customers', token, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateCustomer(token: string | null, id: number, data: Partial<Customer>): Promise<Customer> {
    return fetchWithAuth(`/customers/${id}`, token, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteCustomer(token: string | null, id: number): Promise<{ success: boolean; message: string }> {
    return fetchWithAuth(`/customers/${id}`, token, {
      method: 'DELETE',
    });
  },

  // Orders
  async getOrders(token: string | null): Promise<Order[]> {
    return fetchWithAuth('/orders', token);
  },

  async getOrder(token: string | null, id: number): Promise<Order> {
    return fetchWithAuth(`/orders/${id}`, token);
  },

  async createOrder(token: string | null, data: { customerId: number; items: { productId: number; quantity: number }[] }): Promise<Order> {
    return fetchWithAuth('/orders', token, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async cancelOrder(token: string | null, id: number): Promise<Order> {
    return fetchWithAuth(`/orders/${id}/cancel`, token, {
      method: 'POST',
    });
  },
};
