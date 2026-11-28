// services/seatService.ts
import api from './api';

export interface Seat {
  id: number;
  concert_id: number;
  ticket_category_id: number;
  seat_code: string;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  reserved_order_id?: number | null;
  reserved_until?: string | null;
}

export const seatService = {
  getSeats: async (concertId: number, categoryId: number) => {
    const { data } = await api.get<{ success: boolean; data: Seat[] }>('/seats', {
      params: { concert_id: concertId, ticket_category_id: categoryId },
    });
    return data.data ?? [];
  },
};