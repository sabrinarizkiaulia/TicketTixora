// services/paymentService.ts
import api from './api';

export const paymentService = {
  createPayment: async (payload: { order_id: number; payment_method: string }) => {
    const { data } = await api.post<{
      success: boolean;
      message: string;
      snap_token: string;
      redirect_url: string;
      selected_method: string;
      data: any;
    }>('/payments/create', payload);
    return data;
  },

  getPaymentStatus: async (orderId: number | string) => {
    const { data } = await api.get<{ success: boolean; data: any }>(`/payments/status/${orderId}`);
    return data.data;
  },

  syncPaymentStatus: async (orderId: number | string) => {
    const { data } = await api.get<{ success: boolean; message: string }>(`/payments/sync/${orderId}`);
    return data;
  },
};