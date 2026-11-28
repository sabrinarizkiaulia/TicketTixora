"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  CalendarDays,
  Ticket,
  CreditCard,
  DollarSign,
  ShieldCheck,
  Search,
  ArrowUpRight,
  Heart,
  TrendingUp,
  Music,
  Star,
  Eye,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

// ==========================================
// SKELETON LOADING
// ==========================================
function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm animate-pulse">
      <div className="mb-3 h-9 w-9 rounded-lg bg-slate-200" />
      <div className="h-3 w-1/2 rounded bg-slate-200 mb-2" />
      <div className="h-6 w-3/4 rounded bg-slate-200" />
    </div>
  );
}

function SkeletonTable() {
  return (
    <div className="animate-pulse space-y-4 p-5">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex gap-4">
          <div className="h-4 w-1/4 rounded bg-slate-200" />
          <div className="h-4 w-1/4 rounded bg-slate-200" />
          <div className="h-4 w-1/4 rounded bg-slate-200" />
          <div className="h-4 w-1/4 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

// ==========================================
// ILUSTRASI KARTUN KONSER (SVG MURNI)
// ==========================================
const ConcertIllustration = () => (
  <svg viewBox="0 0 400 300" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto max-w-[320px] drop-shadow-2xl">
    <path d="M100 0 L60 120 L140 120 Z" fill="url(#spotlight1)" opacity="0.4" />
    <path d="M300 0 L260 120 L340 120 Z" fill="url(#spotlight2)" opacity="0.4" />
    <rect x="80" y="180" width="240" height="100" rx="10" fill="#1E293B" />
    <rect x="80" y="180" width="240" height="15" rx="5" fill="#334155" />
    <path d="M100 180 V280 M300 180 V280" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
    <rect x="160" y="210" width="80" height="40" rx="5" fill="#0F172A" stroke="#4F8CFF" strokeWidth="2" />
    <circle cx="120" cy="195" r="4" fill="#FBBF24" />
    <circle cx="280" cy="195" r="4" fill="#FBBF24" />
    <g transform="translate(180, 160)">
      <rect x="5" y="20" width="30" height="35" rx="10" fill="#4F8CFF" />
      <circle cx="20" cy="10" r="15" fill="#FCD34D" />
      <path d="M5 10 Q20 -5 35 10" stroke="#1E293B" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="15" cy="10" r="2" fill="#1E293B" />
      <circle cx="25" cy="10" r="2" fill="#1E293B" />
      <ellipse cx="20" cy="16" rx="4" ry="6" fill="#EF4444" />
      <rect x="30" y="15" width="4" height="15" rx="2" fill="#64748B" />
      <circle cx="32" cy="15" r="4" fill="#94A3B8" />
      <path d="M5 30 Q-5 40 5 45" stroke="#FCD34D" strokeWidth="6" strokeLinecap="round" />
      <path d="M35 30 Q45 20 40 10" stroke="#FCD34D" strokeWidth="6" strokeLinecap="round" />
    </g>
    <g transform="translate(100, 240)">
      <circle cx="10" cy="10" r="10" fill="#FCA5A5" />
      <rect x="2" y="20" width="16" height="20" rx="5" fill="#EF4444" />
      <circle cx="7" cy="10" r="1.5" fill="#1E293B" />
      <circle cx="13" cy="10" r="1.5" fill="#1E293B" />
      <path d="M8 14 Q10 16 12 14" stroke="#1E293B" strokeWidth="1.5" fill="none" />
    </g>
    <g transform="translate(270, 240)">
      <circle cx="10" cy="10" r="10" fill="#93C5FD" />
      <rect x="2" y="20" width="16" height="20" rx="5" fill="#3B82F6" />
      <circle cx="7" cy="10" r="1.5" fill="#1E293B" />
      <circle cx="13" cy="10" r="1.5" fill="#1E293B" />
      <path d="M8 14 Q10 16 12 14" stroke="#1E293B" strokeWidth="1.5" fill="none" />
    </g>
    <g transform="translate(60, 80) rotate(-15)">
      <rect x="0" y="0" width="40" height="25" rx="4" fill="#F472B6" />
      <circle cx="10" cy="12.5" r="3" fill="#FBCFE8" />
      <line x1="20" y1="5" x2="35" y2="5" stroke="#FBCFE8" strokeWidth="2" strokeLinecap="round" />
      <line x1="20" y1="12.5" x2="35" y2="12.5" stroke="#FBCFE8" strokeWidth="2" strokeLinecap="round" />
      <line x1="20" y1="20" x2="30" y2="20" stroke="#FBCFE8" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="translate(320, 110) rotate(15)">
      <rect x="0" y="0" width="35" height="20" rx="4" fill="#A78BFA" />
      <circle cx="8" cy="10" r="2.5" fill="#DDD6FE" />
      <line x1="15" y1="5" x2="30" y2="5" stroke="#DDD6FE" strokeWidth="2" strokeLinecap="round" />
      <line x1="15" y1="10" x2="30" y2="10" stroke="#DDD6FE" strokeWidth="2" strokeLinecap="round" />
    </g>
    <defs>
      <linearGradient id="spotlight1" x1="100" y1="0" x2="100" y2="120" gradientUnits="userSpaceOnUse">
        <stop stopColor="#67E8F9" stopOpacity="0.8" />
        <stop offset="1" stopColor="#67E8F9" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="spotlight2" x1="300" y1="0" x2="300" y2="120" gradientUnits="userSpaceOnUse">
        <stop stopColor="#4F8CFF" stopOpacity="0.8" />
        <stop offset="1" stopColor="#4F8CFF" stopOpacity="0" />
      </linearGradient>
    </defs>
  </svg>
);

// ==========================================
// FORMAT DATA
// ==========================================
const formatRupiah = (value) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
};

const formatTanggal = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatStatus = (status) => {
  const labels = {
    PENDING: "Menunggu",
    PENDING_REVIEW: "Menunggu Review",
    UNDER_REVIEW: "Sedang Ditinjau",
    PAID: "Berhasil",
    SUCCESS: "Berhasil",
    EXPIRED: "Kedaluwarsa",
    CANCELLED: "Dibatalkan",
    APPROVED: "Disetujui",
    REJECTED: "Ditolak",
    NEED_REVISION: "Perlu Revisi",
  };
  return labels[status] || status || "-";
};

const getStatusStyle = (status) => {
  if (["PAID", "SUCCESS", "APPROVED"].includes(status)) {
    return "bg-emerald-50 text-emerald-700 border border-emerald-100";
  }
  if (["REJECTED", "CANCELLED", "EXPIRED"].includes(status)) {
    return "bg-red-50 text-red-700 border border-red-100";
  }
  return "bg-amber-50 text-amber-700 border border-amber-100";
};

// ==========================================
// KOMPONEN DASHBOARD ADMIN
// ==========================================
export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [stats, setStats] = useState(null);
  const [pendingEvents, setPendingEvents] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("token") || localStorage.getItem("tixora_token");
        if (!token) throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
        const headers = { Authorization: `Bearer ${token}` };
        const fetchAPI = async (url) => {
          const response = await fetch(`${API_URL}${url}`, { method: "GET", headers, cache: "no-store" });
          const result = await response.json();
          if (!response.ok || result.success === false) throw new Error(result.message || `Gagal mengambil data dari ${url}`);
          return result;
        };

        const [dashboardData, concertData, orderData] = await Promise.all([
          fetchAPI("/admin/dashboard"),
          fetchAPI("/concerts/my"),
          fetchAPI("/admin/orders"),
        ]);

        const statistics = dashboardData.statistics || dashboardData.data?.statistics || {};
        setStats({
          totalUsers: Number(statistics.totalUsers || 0),
          totalEOs: Number(statistics.totalEO || 0),
          totalEvents: Number(statistics.totalConcerts || 0),
          totalTickets: null,
          totalTransactions: Number(statistics.totalOrders || 0),
          totalRevenue: Number(statistics.totalRevenue || 0),
        });

        const events = Array.isArray(concertData.data) ? concertData.data : [];
        setPendingEvents(events.filter((event) => event.status === "PENDING_REVIEW"));

        const orders = Array.isArray(orderData.orders) ? orderData.orders : Array.isArray(orderData.data) ? orderData.data : [];
        setRecentTransactions(orders.slice(0, 5));

      } catch (err) {
        console.error("Dashboard Admin Error:", err);
        setError(err.message || "Gagal memuat dashboard admin.");
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  const filteredTransactions = useMemo(() => {
    if (!searchQuery) return recentTransactions;
    const lowerQuery = searchQuery.toLowerCase();
    return recentTransactions.filter((trx) => 
      (trx.booking_code || trx.id || "").toLowerCase().includes(lowerQuery) ||
      (trx.customer_name || "").toLowerCase().includes(lowerQuery)
    );
  }, [recentTransactions, searchQuery]);

  const chartData = useMemo(() => {
    if (recentTransactions.length === 0) return [];
    return [...recentTransactions].reverse().map((trx) => ({
      label: trx.booking_code ? trx.booking_code.substring(0, 6) : "TRX",
      value: Number(trx.total_amount) || 0,
    }));
  }, [recentTransactions]);

  const maxChartValue = Math.max(...chartData.map(d => d.value), 1);

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">

      {/* HERO SECTION */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#111827] to-[#1E293B] px-8 py-14 shadow-2xl md:px-12 md:py-16">
        <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-[#4F8CFF]/20 blur-[100px]" />
        <div className="absolute -left-10 -bottom-10 h-64 w-64 rounded-full bg-[#67E8F9]/20 blur-[80px]" />
        <div className="relative z-10 flex flex-col-reverse items-center justify-between gap-10 md:flex-row md:items-center">
          <div className="max-w-xl text-center md:text-left">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#4F8CFF]/30 bg-[#4F8CFF]/10 px-4 py-2 backdrop-blur-sm">
              <ShieldCheck size={16} className="text-[#67E8F9]" />
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#67E8F9]">
                Administrator System
              </span>
            </div>
            <h1 className="text-4xl font-extrabold leading-tight text-white md:text-5xl lg:text-6xl">
              Tixora Control <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#67E8F9] to-[#4F8CFF]">Center.</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-300 md:text-lg">
              Siap menggebrak panggung? Kelola konser, pantau penjualan tiket, dan pastikan antusiasme penggemar tetap membara dengan kontrol penuh di ujung jari Anda.
            </p>
          </div>
          <div className="relative w-full max-w-[340px] shrink-0 md:max-w-[400px] flex justify-center">
            <ConcertIllustration />
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600">
          {error}
        </div>
      )}

      {/* STATISTIK UTAMA */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-purple-100 bg-purple-50 p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white shadow-sm">
            <Users size={20} />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-purple-800">Total Pengguna</p>
          <h3 className="mt-1 text-2xl font-black text-purple-900">{loading ? "-" : (stats?.totalUsers ?? 0)}</h3>
          <p className="mt-1 text-xs text-purple-600">Pengguna terdaftar</p>
        </div>
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Building2 size={20} />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-800">Total EO</p>
          <h3 className="mt-1 text-2xl font-black text-blue-900">{loading ? "-" : (stats?.totalEOs ?? 0)}</h3>
          <p className="mt-1 text-xs text-blue-600">Event Organizer aktif</p>
        </div>
        <div className="rounded-2xl border border-rose-100 bg-rose-50 p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm">
            <Heart size={20} />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-rose-800">Total Event</p>
          <h3 className="mt-1 text-2xl font-black text-rose-900">{loading ? "-" : (stats?.totalEvents ?? 0)}</h3>
          <p className="mt-1 text-xs text-rose-600">Event tersedia</p>
        </div>
      </section>

      {/* STATISTIK SEKUNDER */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <Ticket size={24} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Tiket Terjual</p>
            <h3 className="mt-1 text-xl font-black text-[#172033]">{loading ? "-" : (stats?.totalTickets ?? "-")}</h3>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <CreditCard size={24} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Transaksi</p>
            <h3 className="mt-1 text-xl font-black text-[#172033]">{loading ? "-" : (stats?.totalTransactions ?? 0)}</h3>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <DollarSign size={24} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Pendapatan</p>
            <h3 className="mt-1 text-xl font-black text-[#172033]">{loading ? "-" : formatRupiah(stats?.totalRevenue)}</h3>
          </div>
        </div>
      </section>

      {/* TRANSAKSI TERBARU & GRAFIK */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-[#172033]">Transaksi Terbaru</h3>
              <p className="text-[11px] text-slate-500">Daftar pembelian tiket terbaru.</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input
                  type="text"
                  placeholder="Cari kode / nama..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full sm:w-48 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs outline-none transition focus:border-[#4F8CFF] focus:bg-white focus:ring-2 focus:ring-[#4F8CFF]/20"
                />
              </div>
              <Link href="/admin/transactions" className="flex items-center gap-1 text-xs font-bold text-[#4F8CFF] hover:underline whitespace-nowrap">
                Lihat Semua <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <SkeletonTable />
            ) : filteredTransactions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {searchQuery ? "Transaksi tidak ditemukan." : "Belum ada transaksi terbaru."}
              </div>
            ) : (
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-bold">Kode TRX</th>
                    <th className="px-5 py-3 font-bold">Pembeli</th>
                    <th className="px-5 py-3 font-bold">Total</th>
                    <th className="px-5 py-3 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((trx) => (
                    <tr key={trx.id} className="transition-colors hover:bg-slate-50">
                      <td className="px-5 py-3 font-semibold text-[#172033]">{trx.booking_code || trx.id}</td>
                      <td className="px-5 py-3">{trx.customer_name || "-"}</td>
                      <td className="px-5 py-3 font-bold text-[#172033]">{formatRupiah(trx.total_amount)}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${getStatusStyle(trx.status)}`}>
                          {formatStatus(trx.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* GRAFIK SIMPLE */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#172033]">Grafik Pendapatan</h3>
              <p className="text-[11px] text-slate-500">Berdasarkan 5 transaksi terakhir</p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <TrendingUp size={16} />
            </div>
          </div>

          {loading ? (
            <div className="flex flex-1 items-end gap-2 animate-pulse pb-8">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="w-full rounded-t-md bg-slate-200" style={{ height: `${Math.random() * 60 + 20}%` }} />
              ))}
            </div>
          ) : chartData.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="text-sm text-slate-400">Belum ada data grafik.</div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-end">
              <div className="flex h-48 items-end gap-3 pb-2">
                {chartData.map((data, index) => {
                  const heightPercent = (data.value / maxChartValue) * 100;
                  return (
                    <div key={index} className="group relative flex w-full flex-col items-center justify-end h-full">
                      <div className="absolute -top-8 z-10 hidden rounded bg-[#0B1120] px-2 py-1 text-[10px] text-white group-hover:block whitespace-nowrap">
                        {formatRupiah(data.value)}
                      </div>
                      <div 
                        className="w-full rounded-t-md bg-[#4F8CFF] transition-all duration-300 hover:bg-blue-700" 
                        style={{ height: `${Math.max(heightPercent, 5)}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2">
                {chartData.map((data, index) => (
                  <span key={index} className="text-[10px] text-slate-400 truncate w-full text-center">
                    {data.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ======================================
          PERSETUJUAN EVENT (TABEL MODERN)
      ====================================== */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-[#172033]">Persetujuan Event</h3>
            <p className="text-[11px] text-slate-500">Daftar event yang menunggu review Anda.</p>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
            {pendingEvents.length} Pending
          </span>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <SkeletonTable />
          ) : pendingEvents.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Tidak ada event yang menunggu persetujuan.
            </div>
          ) : (
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-bold">Nama Event</th>
                  <th className="px-5 py-3 font-bold">Penyelenggara</th>
                  <th className="px-5 py-3 font-bold">Tanggal</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingEvents.map((ev) => (
                  <tr key={ev.id} className="transition-colors hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          <Music size={16} />
                        </div>
                        <span className="font-bold text-[#172033] line-clamp-1">
                          {ev.title || ev.name || "Event tanpa nama"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-slate-400" />
                        <span className="text-xs">{ev.organizer_name || ev.eo || ev.artist || "-"}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <CalendarDays size={14} className="text-slate-400" />
                        <span className="text-xs">{formatTanggal(ev.event_date)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700 border border-amber-100">
                        Pending
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/admin/events/${ev.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                      >
                        <Eye size={14} />
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

    </div>
  );
}