// constants/config.ts
import Constants from 'expo-constants';

const localhost = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';

// GANTI port 5000 sesuai backend Anda
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? `http://${localhost}:5000/api`;

export const APP_NAME = 'TicketTixora';

export const STORAGE_KEYS = {
  TOKEN: 'tickettixora_token',
  USER: 'tickettixora_user',
};