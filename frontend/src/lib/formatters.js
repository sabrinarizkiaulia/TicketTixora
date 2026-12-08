
export function formatRupiah(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "Rp0";
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTanggal(value) {
  if (!value) return "-";

  // Menangani tanggal database tanpa menggeser tanggal akibat timezone.
  const dateString =
    typeof value === "string" ? value.slice(0, 10) : value;

  const date = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
// Tambahkan ini di src/lib/formatter.js
export const formatStatus = (status) => {
  if (!status) return "-";
  
  const labels = {
    PENDING: "Menunggu",
    PENDING_REVIEW: "Menunggu Review",
    UNDER_REVIEW: "Sedang Ditinjau",
    NEED_REVISION: "Perlu Revisi",
    PAID: "Berhasil",
    SETTLEMENT: "Berhasil",
    CAPTURE: "Berhasil",
    SUCCESS: "Berhasil",
    FAILED: "Gagal",
    EXPIRED: "Kedaluwarsa",
    CANCELLED: "Dibatalkan",
    REFUNDED: "Dikembalikan",
    PUBLISHED: "Dipublikasikan",
    DRAFT: "Draft",
    APPROVED: "Disetujui",
    REJECTED: "Ditolak",
  };

  return labels[status.toUpperCase()] || status;
};