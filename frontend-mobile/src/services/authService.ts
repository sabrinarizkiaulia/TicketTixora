// src/services/authService.ts
import api from './api';

export const authService = {
  register: async (payload: { name: string; email: string; password: string }) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  login: async (payload: { email: string; password: string }) => {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data;
  },
};