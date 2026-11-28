// types/user.ts
export type UserRole = 'USER' | 'EO' | 'ADMIN';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active?: number;
  created_at?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user: User;
  token: string;
  data?: { user: User; token: string };
}