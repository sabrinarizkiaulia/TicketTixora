// src/lib/auth.js
import {
  getToken,
  getStoredUser,
  authApi,
  clearSession,
} from "@/lib/api";

export function getCurrentUser() {
  return getStoredUser();
}

export async function verifySession() {
  const token = getToken();

  if (!token) {
    throw new Error("Sesi login tidak ditemukan");
  }

  try {
    const user = await authApi.getMe();

    if (!user || !user.role) {
      throw new Error("Data akun tidak valid");
    }

    return user;
  } catch (error) {
    clearSession();
    throw error;
  }
}

export function hasRole(userRole, allowedRoles = []) {
  if (!userRole || !Array.isArray(allowedRoles)) {
    return false;
  }

  return allowedRoles.some(
    (role) => role.toUpperCase() === userRole.toUpperCase()
  );
}

export function getDashboardPath(role) {
  switch (role?.toUpperCase()) {
    case "USER":
    case "CUSTOMER":
      return "/customer";

    case "EO":
      return "/organizer";

    case "ADMIN":
      return "/admin";

    default:
      return "/login";
  }
}