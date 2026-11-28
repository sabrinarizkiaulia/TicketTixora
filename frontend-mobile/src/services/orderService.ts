// services/orderService.ts
import api from './api';
import { Order } from '../types/order';

export const orderService = {
  createOrder: async (payload: { concert_id: number; ticket_category_id: number; quantity: number }) => {
    const { data } = await api.post<{ success: boolean; message: string; data: Order }>('/orders', payload);
    return data.data;
  },

  getMyOrders: async () => {
    const { data } = await api.get<{ success: boolean; total: number; data: Order[] }>('/orders/my-orders');
    return data.data ?? [];
  },

  getOrderById: async (id: number | string) => {
    const { data } = await api.get<{ success: boolean; data: Order }>(`/orders/${id}`);
    return data.data;
  },

  cancelOrder: async (id: number | string) => {
    const { data } = await api.patch<{ success: boolean; message: string }>(`/orders/${id}/cancel`);
    return data;
  },
};