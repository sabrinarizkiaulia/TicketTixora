const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const API_BASE = RAW_API_URL.replace(/\/+$/, "").endsWith("/api")
  ? RAW_API_URL.replace(/\/+$/, "")
  : `${RAW_API_URL.replace(/\/+$/, "")}/api`;

const TOKEN_KEY = "tixora_token";
const USER_KEY = "tixora_user";

// ========================================
// TOKEN MANAGEMENT
// ========================================

export const getToken = () => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
};

export const getStoredUser = () => {
  if (typeof window === "undefined") return null;

  try {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
};

export const saveSession = (token, user) => {
  if (typeof window === "undefined") return;

  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = () => {
  if (typeof window === "undefined") return;

  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

// ========================================
// API REQUEST HANDLER
// ========================================

export async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers = {
    Accept: "application/json",
    ...(options.body !== undefined && !isFormData
      ? { "Content-Type": "application/json" }
      : {}),
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`,
    {
      ...options,
      headers,
      cache: "no-store",
    }
  );

  let result;

  try {
    result = await response.json();
  } catch {
    result = {
      success: false,
      message: "Response dari server tidak valid",
    };
  }

  if (!response.ok || result.success === false) {
    if (response.status === 401 && token) {
      clearSession();
      if (typeof window !== "undefined") {
        const currentPath = window.location.pathname;
        if (currentPath !== "/login" && currentPath !== "/register") {
          window.location.href = "/login";
        }
      }
    }

    throw new Error(
      result.message || `Request gagal (Status: ${response.status})`
    );
  }

  return result;
}

// ========================================
// 1. AUTH API
// ========================================
export const authApi = {
  register: async (payload) => {
    const result = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const user = result.user || result.data?.user;
    const token = result.token || result.data?.token;
    if (token && user) saveSession(token, user);
    return result;
  },

  login: async (payload) => {
    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const user = result.user || result.data?.user;
    const token = result.token || result.data?.token;
    if (token && user) saveSession(token, user);
    return { ...result, user, token };
  },

  getMe: async () => {
    const result = await apiRequest("/auth/me", { method: "GET" });
    const user = result.user || result.data?.user || result.data;
    if (user && typeof window !== "undefined") {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    return user;
  },

  updateProfile: async (payload) => {
    const result = await apiRequest("/auth/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    const user = result.user || result.data?.user || result.data;
    if (user && typeof window !== "undefined") {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    return result;
  },

  changePassword: async (payload) => {
    return apiRequest("/auth/change-password", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  logout: () => {
    clearSession();
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  },
};

// ========================================
// 2. CUSTOMER API
// ========================================
export const customerApi = {
  getDashboard: () => apiRequest("/user/dashboard"),
  getProfile: () => apiRequest("/user/profile"),
  updateProfile: (payload) => apiRequest("/user/profile", { method: "PUT", body: JSON.stringify(payload) }),

  getConcerts: (params = "") => apiRequest(`/concerts${params ? `?${params}` : ""}`),
  getConcertDetail: (id) => apiRequest(`/concerts/${id}`),
  getTicketCategories: (concertId) => apiRequest(`/ticket-categories/concert/${concertId}`),

  getOrders: () => apiRequest("/orders/my-orders"),
  getOrderDetail: (id) => apiRequest(`/orders/${id}`),
  createOrder: (payload) => apiRequest("/orders", { method: "POST", body: JSON.stringify(payload) }),
  cancelOrder: (id) => apiRequest(`/orders/${id}/cancel`, { method: "PATCH" }),

  createPayment: (orderId, paymentMethod = "bank_transfer") => 
    apiRequest("/payments/create", {
      method: "POST",
      body: JSON.stringify({ order_id: orderId, payment_method: paymentMethod }),
    }),
  getPaymentStatus: (orderId) => apiRequest(`/payments/status/${orderId}`),

  getTickets: () => apiRequest("/tickets/my-tickets"),
  getTicketDetail: (id) => apiRequest(`/tickets/${id}`),

  getFavorites: () => apiRequest("/favorites"),
  addFavorite: (concertId) => apiRequest(`/favorites/${concertId}`, { method: "POST" }),
  removeFavorite: (concertId) => apiRequest(`/favorites/${concertId}`, { method: "DELETE" }),
};

// ========================================
// 3. EVENT ORGANIZER (EO) API
// ========================================
export const eoApi = {
  // Dashboard & Profil
  getDashboard: () => apiRequest("/eo/dashboard"),
  getProfile: () => apiRequest("/eo/profile"),
  
  // Pengajuan Menjadi EO
  submitApplication: (formData) => apiRequest("/eo/applications", { method: "POST", body: formData }),
  getMyApplication: () => apiRequest("/eo/applications/me"),
  updateApplication: (id, payload) => apiRequest(`/eo/applications/${id}`, { method: "PUT", body: JSON.stringify(payload) }),

  // Konser
  getConcerts: () => apiRequest("/eo/concerts"),
  getConcertById: (id) => apiRequest(`/concerts/my/${id}`),
  createConcert: (formData) => apiRequest("/concerts", { method: "POST", body: formData }),
  updateConcert: (id, formData) => apiRequest(`/concerts/${id}`, { method: "PUT", body: formData }),
  updateConcertStatus: (id, status) => apiRequest(`/concerts/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  deleteConcert: (id) => apiRequest(`/concerts/${id}`, { method: "DELETE" }),
  
  // KATEGORI TIKET (TAMBAHAN BARU)
  getCategories: (concertId) => apiRequest(`/ticket-categories/concert/${concertId}`),
  createCategory: (payload) => apiRequest("/ticket-categories", { method: "POST", body: JSON.stringify(payload) }),
  updateCategory: (id, payload) => apiRequest(`/ticket-categories/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteCategory: (id) => apiRequest(`/ticket-categories/${id}`, { method: "DELETE" }),
  
  // Pesanan & Attendee
  getOrders: () => apiRequest("/eo/orders"),
  getAttendees: () => apiRequest("/eo/attendees"),
  
  // Scan Tiket
  getScanLogs: () => apiRequest("/eo/scan-logs"),
  scanTicket: (qrToken) => apiRequest("/eo/scan", { method: "POST", body: JSON.stringify({ qr_token: qrToken }) }),
};

// ========================================
// 4. ADMIN API
// ========================================
export const adminApi = {
  // Dashboard
  getDashboard: () => apiRequest("/admin/dashboard"),

  // Manajemen User
  getUsers: () => apiRequest("/admin/customer"),
  getUserById: (id) => apiRequest(`/admin/customer/${id}`),
  updateUserStatus: (id, status) => apiRequest(`/admin/customer/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  updateUserRole: (id, role) => apiRequest(`/admin/customer/${id}/role`, { method: "PATCH", body: JSON.stringify({ role }) }),

  // Verifikasi EO
  getEOApplications: () => apiRequest("/admin/eo-applications"),
  getEOApplicationDetail: (id) => apiRequest(`/admin/eo-applications/${id}`),
  reviewEOApplication: (id, payload) => apiRequest(`/admin/eo-applications/${id}/review`, { method: "PATCH", body: JSON.stringify(payload) }),

  // Transaksi & Audit
  getOrders: () => apiRequest("/admin/orders"),
  getAuditLogs: () => apiRequest("/admin/audit-logs"),
};

export { API_BASE };