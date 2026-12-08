import { SERVER_URL } from "./config";

export const rupiah = (v) => "Rp " + Math.round(Number(v || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
export const fmtDate = (v) => {
  if (!v) return "-";
  const d = new Date(v);
  if (isNaN(d.getTime())) return "-";
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
};

export const imageUrl = (c) => {
  const p = c?.image_url || c?.image || c?.poster || c?.cover || c?.thumbnail || c?.banner || null;
  if (!p) return null;
  if (p.startsWith("http")) return p;
  return `${SERVER_URL}${p.startsWith("/") ? p : "/" + p}`;
};

export const getList = (r) => {
  if (Array.isArray(r)) return r;
  for (const k of ["data", "concerts", "favorites", "orders", "tickets", "categories"]) {
    if (Array.isArray(r?.[k])) return r[k];
    if (Array.isArray(r?.data?.[k])) return r.data[k];
  }
  return [];
};

export const availableQuota = (c) => {
  if (c.available_quota !== undefined) return Math.max(0, Number(c.available_quota) || 0);
  return Math.max(0, (Number(c.quota) || 0) - (Number(c.sold_tickets) || 0) - (Number(c.pending_tickets) || 0));
};
