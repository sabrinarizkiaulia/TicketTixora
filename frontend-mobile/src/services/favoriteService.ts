// services/favoriteService.ts
import api from './api';

export const favoriteService = {
  getFavorites: async () => {
    const { data } = await api.get<{ success: boolean; data: any[] }>('/favorites');
    return data.data ?? [];
  },

  addFavorite: async (concertId: number) => {
    const { data } = await api.post<{ success: boolean; message: string }>(`/favorites/${concertId}`);
    return data;
  },

  removeFavorite: async (concertId: number) => {
    const { data } = await api.delete<{ success: boolean; message: string }>(`/favorites/${concertId}`);
    return data;
  },
};