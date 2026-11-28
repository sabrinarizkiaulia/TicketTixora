
import api from './api';

export const cityService = {
  getAll: async () => {
    const response = await api.get('/kota');
    return response.data?.data ?? [];
  },

  getById: async (idKota: number | string) => {
    const response = await api.get(`/kota/${idKota}`);
    return response.data?.data ?? null;
  },
};
