// utils/validators.ts
export const isValidEmail = (email: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());

export const isStrongPassword = (password: string) =>
  String(password).length >= 8;