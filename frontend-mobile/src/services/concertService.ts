// services/concertService.ts
import api from './api';
import { Concert, TicketCategory } from '../types/event';

export const concertService = {
  getAllConcerts: async () => {
    const { data } = await api.get<{ success: boolean; total: number; data: Concert[] }>('/concerts');
    return data.data ?? [];
  },

  getConcertById: async (id: number | string) => {
    const { data } = await api.get<{ success: boolean; data: Concert & { categories: TicketCategory[] } }>(`/concerts/${id}`);
    return data.data;
  },
};