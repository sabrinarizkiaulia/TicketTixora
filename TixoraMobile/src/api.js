import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE } from "./config";

export const TOKEN_KEY = "tixora_token";
export const USER_KEY = "tixora_user";

// ✏️ SESUAIKAN path ini dengan route backend kamu (satu-satunya tempat yang perlu diubah)
const EP = {
  login: "/auth/login",
  register: "/auth/register",
  dashboard: "/user/dashboard",
  profile: "/user/profile",
  changePassword: "/user/change-password",
  concerts: "/concerts",
  concertDetail: (id) => `/concerts/${id}`,
  categories: (id) => `/concerts/${id}/categories`,
  orders: "/orders",
  orderDetail: (id) => `/orders/${id}`,
  cancelOrder: (id) => `/orders/${id}/cancel`,
  payment: "/payments",
  tickets: "/tickets",
  favorites: "/favorites",
  removeFavorite: (id) => `/favorites/${id}`,
};

async function request(path, { method = "GET", body } = {}) {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error("Tidak dapat terhubung ke server. Cek IP di src/config.js & pastikan HP satu WiFi.");
  }
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok || data?.success === false) {
    throw new Error(data?.message || data?.error || `Request gagal (${res.status})`);
  }
  return data;
}

export const customerApi = {
  login: (email, password) => request(EP.login, { method: "POST", body: { email, password } }),
  register: (payload) => request(EP.register, { method: "POST", body: payload }),
  getDashboard: () => request(EP.dashboard),
  getProfile: () => request(EP.profile),
  updateProfile: (b) => request(EP.profile, { method: "PUT", body: b }),
  changePassword: (b) => request(EP.changePassword, { method: "PUT", body: b }),
  getConcerts: (qs = "") => request(`${EP.concerts}${qs ? "?" + qs : ""}`),
  getConcertDetail: (id) => request(EP.concertDetail(id)),
  getTicketCategories: (id) => request(EP.categories(id)),
  getOrders: () => request(EP.orders),
  createOrder: (b) => request(EP.orders, { method: "POST", body: b }),
  getOrderDetail: (id) => request(EP.orderDetail(id)),
  cancelOrder: (id) => request(EP.cancelOrder(id), { method: "PUT" }),
  createPayment: (orderId, method = "bank_transfer") =>
    request(EP.payment, { method: "POST", body: { order_id: orderId, payment_method: method } }),
  getTickets: () => request(EP.tickets),
  getFavorites: () => request(EP.favorites),
  addFavorite: (concertId) => request(EP.favorites, { method: "POST", body: { concert_id: concertId } }),
  removeFavorite: (concertId) => request(EP.removeFavorite(concertId), { method: "DELETE" }),
};
