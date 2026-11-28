// services/userService.ts
import api from './api';
import { Order, ETicket } from '../types/order';
import { Concert } from '../types/event';
import { User } from '../types/user';

export const userService = {
  getDashboard: async () => {
    const { data } = await api.get<{ success: boolean; data: any }>('/user/dashboard');
    return data.data;
  },

  getOrders: async () => {
    const { data } = await api.get<{ success: boolean; data: Order[] }>('/user/orders');
    return data.data ?? [];
  },

  getTickets: async () => {
    const { data } = await api.get<{ success: boolean; data: ETicket[] }>('/user/tickets');
    return data.data ?? [];
  },

  getProfile: async () => {
    const { data } = await api.get<{ success: boolean; data: User }>('/user/profile');
    return data.data;
  },

  updateProfile: async (payload: { name: string; email: string }) => {
    const { data } = await api.put<{ success: boolean; data: User }>('/user/profile', payload);
    return data.data;
  },
};