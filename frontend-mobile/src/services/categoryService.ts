// services/categoryService.ts
import api from './api';
import { TicketCategory } from '../types/event';

export const categoryService = {
  getCategoriesByConcert: async (concertId: number | string) => {
    const { data } = await api.get<{ success: boolean; total: number; data: TicketCategory[] }>(
      `/ticket-categories/concert/${concertId}`
    );
    return data.data ?? [];
  },
};