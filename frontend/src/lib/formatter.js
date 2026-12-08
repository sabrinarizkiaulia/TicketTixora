// src/lib/formatters.js
export const formatRupiah = (value) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
};

export const formatTanggal = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export const formatStatus = (status) => {
  const labels = {
    PENDING: "Menunggu",
    PENDING_REVIEW: "Menunggu Review",
    PAID: "Berhasil",
    EXPIRED: "Kedaluwarsa",
    CANCELLED: "Dibatalkan",
    APPROVED: "Disetujui",
    REJECTED: "Ditolak",
    PUBLISHED: "Tayang",
    DRAFT: "Draft",
  };
  return labels[status] || status || "-";
};