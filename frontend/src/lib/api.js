
import { getSession } from "next-auth/react";

// ============================================
// API CONFIGURATION
// ============================================

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

export const API_BASE = API_URL;

const DEFAULT_TIMEOUT = 30000;

// ============================================
// SESSION / TOKEN
// ============================================

function saveAuthSession(responseData) {
  if (typeof window === "undefined") return;

  const authData = responseData?.data || responseData;

  const token =
    authData?.token ||
    authData?.accessToken ||
    authData?.access_token;

  const user = authData?.user || authData?.profile;

  if (token) {
    localStorage.setItem("token", token);
    localStorage.setItem("tixora_token", token);
  }

  if (user) {
    localStorage.setItem("user", JSON.stringify(user));
  }
}

export function getToken() {
  if (typeof window === "undefined") return null;

  return (
    localStorage.getItem("token") ||
    localStorage.getItem("tixora_token") ||
    null
  );
}

export function getStoredUser() {
  if (typeof window === "undefined") return null;

  try {
    const user = localStorage.getItem("user");
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  if (typeof window === "undefined") return;

  localStorage.removeItem("token");
  localStorage.removeItem("tixora_token");
  localStorage.removeItem("user");
}

// ============================================
// RESPONSE HANDLER
// ============================================

async function parseResponse(response) {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();

  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// ============================================
// API REQUEST
// ============================================

export async function apiRequest(endpoint, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    timeout = DEFAULT_TIMEOUT,
    ...rest
  } = options;

  // 1. Ambil token
  let token = getToken();

  if (!token && typeof window !== "undefined") {
    try {
      const session = await getSession();

      token =
        session?.accessToken ||
        session?.user?.accessToken ||
        null;

      if (token) {
        localStorage.setItem("token", token);
        localStorage.setItem("tixora_token", token);
      }
    } catch (error) {
      console.warn("Gagal mengambil session NextAuth:", error);
    }
  }

  // 2. Siapkan header
  const requestHeaders = new Headers(headers);

  requestHeaders.set("Accept", "application/json");

  if (token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  // 3. Siapkan body
  let requestBody = body;

  const isFormData =
    typeof FormData !== "undefined" &&
    body instanceof FormData;

  const isBlob =
    typeof Blob !== "undefined" &&
    body instanceof Blob;

  const isURLSearchParams =
    typeof URLSearchParams !== "undefined" &&
    body instanceof URLSearchParams;

  if (isFormData) {
    requestHeaders.delete("Content-Type");
  } else if (
    body !== undefined &&
    body !== null &&
    typeof body === "object" &&
    !isBlob &&
    !isURLSearchParams
  ) {
    requestHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  } else if (typeof body === "string") {
    requestHeaders.set("Content-Type", "application/json");
  }

  // 4. Buat URL
  const cleanEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const url = `${API_URL}${cleanEndpoint}`;

  // 5. Timeout controller
  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeout);

  // 6. Jalankan request
  try {
    const response = await fetch(url, {
      ...rest,
      method,
      headers: requestHeaders,
      body: requestBody,
      signal: controller.signal,
    });

    const result = await parseResponse(response);

    // 7. Tangani HTTP error
    if (!response.ok) {
      const message =
        typeof result === "object" && result !== null
          ? result.message ||
            result.error ||
            result.detail ||
            result.msg
          : result;

      console.error("API Request Failed:", {
        url,
        method,
        status: response.status,
        result,
      });

      if (response.status === 401) {
        console.warn("Token tidak valid atau sudah kedaluwarsa.");
        clearSession();
      }

      if (response.status === 403) {
        throw new Error(
          message || "Kamu tidak memiliki izin untuk mengakses data ini."
        );
      }

      throw new Error(
        message || `Request gagal (${response.status})`
      );
    }

    // 8. Simpan session setelah login/register
    if (
      endpoint.includes("/auth/login") ||
      endpoint.includes("/auth/register")
    ) {
      saveAuthSession(result);
    }

    return result;
  } catch (error) {
    if (error.name === "AbortError") {
      console.error("API Request Timeout:", {
        url,
        method,
        timeout,
      });

      throw new Error(
        `Request ke server melebihi batas waktu ${timeout / 1000} detik.`
      );
    }

    if (
      error instanceof TypeError &&
      error.message.toLowerCase().includes("fetch")
    ) {
      console.error("API Connection Error:", error);

      throw new Error(
        "Tidak dapat terhubung ke server. Pastikan backend berjalan."
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

// ============================================
// QUERY STRING
// ============================================

function buildQuery(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      query.append(key, String(value));
    }
  });

  const queryString = query.toString();

  return queryString ? `?${queryString}` : "";
}

// ============================================
// AUTH API
// ============================================

export const authApi = {
  login(data) {
    return apiRequest("/auth/login", {
      method: "POST",
      body: data,
    });
  },

  register(data) {
    return apiRequest("/auth/register", {
      method: "POST",
      body: data,
    });
  },

  getMe() {
    return apiRequest("/auth/me");
  },

  getProfile() {
    return apiRequest("/auth/profile");
  },

  updateProfile(data) {
    return apiRequest("/auth/profile", {
      method: "PUT",
      body: data,
    });
  },

  changePassword(data) {
    return apiRequest("/auth/change-password", {
      method: "PUT",
      body: data,
    });
  },

  logout() {
    clearSession();
  },
};

// ============================================
// CUSTOMER API
// ============================================

export const customerApi = {
  getMe() {
    return apiRequest("/auth/me");
  },

  // PROFIL CUSTOMER
  // Endpoint mengikuti user.routes.js
  getProfile() {
    return apiRequest("/user/profile");
  },

  updateProfile(data) {
    return apiRequest("/user/profile", {
      method: "PUT",
      body: data,
    });
  },

  getDashboard() {
    return apiRequest("/customer/dashboard");
  },

  getConcerts(params = {}) {
    return apiRequest(`/concerts${buildQuery(params)}`);
  },

  getConcertById(id) {
    return apiRequest(`/concerts/${encodeURIComponent(id)}`);
  },

  getConcertDetail(id) {
    return apiRequest(`/concerts/${encodeURIComponent(id)}`);
  },

  getTicketCategories(concertId) {
    return apiRequest(
      `/ticket-categories/concert/${encodeURIComponent(concertId)}`
    );
  },

  getFavorites() {
    return apiRequest("/user/favorites");
  },

  addFavorite(concertId) {
    return apiRequest(
      `/user/favorites/${encodeURIComponent(concertId)}`,
      { method: "POST" }
    );
  },

  removeFavorite(concertId) {
    return apiRequest(
      `/user/favorites/${encodeURIComponent(concertId)}`,
      { method: "DELETE" }
    );
  },

  getOrders() {
    return apiRequest("/user/orders");
  },

  getOrderById(id) {
    return apiRequest(`/orders/${encodeURIComponent(id)}`);
  },

  getOrderDetail(id) {
    return apiRequest(`/orders/${encodeURIComponent(id)}`);
  },

  createOrder(data) {
    return apiRequest("/orders", {
      method: "POST",
      body: data,
    });
  },

  cancelOrder(id) {
    return apiRequest(
      `/orders/${encodeURIComponent(id)}/cancel`,
      { method: "PUT" }
    );
  },

  createPayment(data) {
    return apiRequest("/payments/create", {
      method: "POST",
      body: data,
    });
  },

  syncPaymentStatus(orderId) {
    return apiRequest(
      `/payments/sync/${encodeURIComponent(orderId)}`
    );
  },

  getTickets() {
    return apiRequest("/user/tickets");
  },

  getMyTickets() {
    return apiRequest("/payments/my-tickets");
  },
};

// ============================================
// EVENT ORGANIZER API
// ============================================

export const eoApi = {
  getDashboard() {
    return apiRequest("/eo/dashboard");
  },

  getConcerts(params = {}) {
    return apiRequest(`/concerts/my${buildQuery(params)}`);
  },

  getConcertById(id) {
    return apiRequest(`/concerts/${encodeURIComponent(id)}`);
  },

  getCategories(concertId) {
    return apiRequest(
      `/ticket-categories/concert/${encodeURIComponent(concertId)}`
    );
  },

  getTicketCategories(concertId) {
    return apiRequest(
      `/ticket-categories/concert/${encodeURIComponent(concertId)}`
    );
  },

  createConcert(data) {
    return apiRequest("/concerts", {
      method: "POST",
      body: data,
    });
  },

  updateConcert(id, data) {
    return apiRequest(`/concerts/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: data,
    });
  },

  deleteConcert(id) {
    return apiRequest(`/concerts/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  // Pesanan milik EO
  getOrders(params = {}) {
    return apiRequest(`/eo/orders${buildQuery(params)}`);
  },

  // Penjualan EO - daftar e-ticket yang sudah dibayar
  getSalesTickets(params = {}) {
    return apiRequest(`/eo/sales/tickets${buildQuery(params)}`);
  },

  // Penjualan EO - detail satu e-ticket
  getSalesTicketDetail(id) {
    return apiRequest(
      `/eo/sales/tickets/${encodeURIComponent(id)}`
    );
  },

  getRevenue() {
    return apiRequest("/eo/revenue");
  },

  requestWithdrawal(data) {
    return apiRequest("/eo/withdrawals", {
      method: "POST",
      body: data,
    });
  },

  cancelWithdrawal(id) {
    return apiRequest(
      `/eo/withdrawals/${encodeURIComponent(id)}/cancel`,
      { method: "PATCH" }
    );
  },
};

// ============================================
// ADMIN API
// ============================================

export const adminApi = {
  getDashboard() {
    return apiRequest("/admin/dashboard");
  },

  getUsers(params = {}) {
    return apiRequest(`/admin/users${buildQuery(params)}`);
  },

  getConcerts(params = {}) {
    return apiRequest(`/admin/concerts${buildQuery(params)}`);
  },

  getOrders(params = {}) {
    return apiRequest(`/admin/orders${buildQuery(params)}`);
  },

  getConcertById(id) {
    return apiRequest(`/concerts/${encodeURIComponent(id)}`);
  },

  updateConcertStatus(id, status) {
    return apiRequest(
      `/concerts/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        body: { status },
      }
    );
  },

  getPlatformRevenue() {
    return apiRequest("/admin/revenue");
  },

  getWithdrawals(params = {}) {
    return apiRequest(`/admin/withdrawals${buildQuery(params)}`);
  },

  reviewWithdrawal(id, data) {
    return apiRequest(
      `/admin/withdrawals/${encodeURIComponent(id)}/review`,
      {
        method: "PUT",
        body: data,
      }
    );
  },
};

// ============================================
// DEFAULT EXPORT
// ============================================

const api = {
  request: apiRequest,
  auth: authApi,
  customer: customerApi,
  eo: eoApi,
  admin: adminApi,
};

export default api;
