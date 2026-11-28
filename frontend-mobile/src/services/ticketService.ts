// services/ticketService.ts
import api from './api';
import { ETicket } from '../types/order';

export const ticketService = {
  getMyTickets: async () => {
    const { data } = await api.get<{ success: boolean; total: number; data: ETicket[] }>('/payments/my-tickets');
    return data.data ?? [];
  },

  getTicketById: async (id: number | string) => {
    const { data } = await api.get<{ success: boolean; data: ETicket }>(`/tickets/${id}`);
    return data.data;
  },
};