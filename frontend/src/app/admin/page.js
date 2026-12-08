"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  CalendarDays,
  Wallet,
  Search,
  ArrowUpRight,
  RefreshCw,
  Clock3,
  AlertCircle,
  ReceiptText,
  CheckCircle2,
  Eye,
  TrendingUp,
  Ticket,
  LoaderCircle,
  Music2,
  BarChart3,
  ChevronRight,
  Activity,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggal, formatStatus } from "@/lib/formatter";

// ==========================================
// STAT CARD COMPONENT
// ==========================================
const StatCard = ({ title, value, description, icon: Icon, colorClass, bgSoft, loading, href }) => {
  const content = (
    <div className="group h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 break-words text-2xl font-bold tracking-tight text-slate-900 transition-colors group-hover:text-blue-700">
            {loading ? "..." : value}
          </h3>
          <p className="mt-2 text-xs leading-5 text-slate-400">{description}</p>
        </div>
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${bgSoft} ${colorClass}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
};

// ==========================================
// ORDER ACTIVITY CHART (DONUT)
// ==========================================
const OrderActivity = ({ paidOrders, pendingOrders, loading }) => {
  const total = Number(paidOrders || 0) + Number(pendingOrders || 0);
  const paidPercent = total > 0 ? (Number(paidOrders || 0) / total) * 100 : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-lg">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
          <Activity size={19} />
        </div>
        <h2 className="font-bold text-slate-900">Aktivitas Pesanan</h2>
      </div>
      <p className="mt-2 text-sm text-slate-500">Ringkasan status pesanan pada platform.</p>

      <div className="mt-6 flex items-center justify-center">
        <div
          className="relative flex h-44 w-44 items-center justify-center rounded-full transition-transform duration-300 hover:scale-105"
          style={{
            background: loading
              ? "#F1F5F9"
              : total === 0
                ? "#E2E8F0"
                : `conic-gradient(#8B5CF6 0% ${paidPercent}%, #FBBF24 ${paidPercent}% 100%)`,
          }}
        >
          <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">
            <span className="text-2xl font-bold text-slate-900">
              {loading ? "..." : total.toLocaleString("id-ID")}
            </span>
            <span className="mt-1 text-xs text-slate-400">Pesanan</span>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <div className="flex items-center justify-between rounded-lg bg-violet-50 p-3 transition hover:bg-violet-100">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-violet-500" />
            <span className="text-sm text-slate-600">Berhasil dibayar</span>
          </div>
          <span className="text-sm font-bold text-slate-900">{loading ? "..." : paidOrders}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-amber-50 p-3 transition hover:bg-amber-100">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-amber-400" />
            <span className="text-sm text-slate-600">Menunggu pembayaran</span>
          </div>
          <span className="text-sm font-bold text-slate-900">{loading ? "..." : pendingOrders}</span>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// MAIN DASHBOARD
// ==========================================
export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [stats, setStats] = useState({
    totalUsers: 0,
    totalEO: 0,
    totalConcerts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    platformRevenue: 0,
    eoRevenue: 0,
    publishedConcerts: 0,
    pendingEO: 0,
    pendingOrders: 0,
    paidOrders: 0,
  });

  const [recentTransactions, setRecentTransactions] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  // ========================================
  // FETCH DASHBOARD DATA
  // ========================================
  const fetchData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      const response = await apiRequest("/admin/dashboard", { method: "GET" });

      if (!response?.success) {
        throw new Error(response?.message || "Gagal mengambil data dashboard");
      }

      const dashboard = response.data?.statistics ? response.data : response;
      const statistics = dashboard.statistics || response.statistics || {};

      setStats({
        totalUsers: Number(statistics.totalUsers ?? statistics.total_users ?? 0),
        totalEO: Number(statistics.totalEO ?? statistics.total_eo ?? 0),
        totalConcerts: Number(statistics.totalConcerts ?? statistics.total_concerts ?? 0),
        totalOrders: Number(statistics.totalOrders ?? statistics.total_orders ?? 0),
        totalRevenue: Number(statistics.totalRevenue ?? statistics.total_revenue ?? 0),
        platformRevenue: Number(statistics.platformRevenue ?? statistics.platform_revenue ?? 0),
        eoRevenue: Number(statistics.eoRevenue ?? statistics.eo_revenue ?? 0),
        publishedConcerts: Number(statistics.publishedConcerts ?? statistics.published_concerts ?? 0),
        pendingEO: Number(statistics.pendingEO ?? statistics.pending_eo ?? 0),
        pendingOrders: Number(statistics.pendingOrders ?? statistics.pending_orders ?? 0),
        paidOrders: Number(statistics.paidOrders ?? statistics.paid_orders ?? 0),
      });

      const orders = dashboard.recentOrders || dashboard.latest_orders || dashboard.latestOrders || response.recentOrders || response.data?.latest_orders || [];
      setRecentTransactions(Array.isArray(orders) ? orders : []);

    } catch (err) {
      console.error("Admin dashboard error:", err);
      setError(err.message || "Terjadi kesalahan saat mengambil data dashboard");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ========================================
  // SEARCH TRANSACTIONS
  // ========================================
  const filteredTransactions = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    if (!keyword) return recentTransactions;

    return recentTransactions.filter((transaction) => {
      const code = String(transaction.booking_code || transaction.order_code || transaction.order_number || transaction.order_id || "").toLowerCase();
      const customer = String(transaction.customer_name || transaction.user_name || transaction.name || "").toLowerCase();
      const concert = String(transaction.concert_title || "").toLowerCase();

      return code.includes(keyword) || customer.includes(keyword) || concert.includes(keyword);
    });
  }, [recentTransactions, searchQuery]);

  // ========================================
  // DATA UNTUK GRAFIK PENJUALAN (7 HARI)
  // ========================================
  const chartData = useMemo(() => {
    const txs = recentTransactions || []; // Menggunakan data transaksi terbaru
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return {
        dateObj: d,
        day: d.getDate(),
        label: new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(d),
        revenue: 0,
      };
    });

    txs.forEach((tx) => {
      if (!tx.created_at) return;
      const txDate = new Date(tx.created_at);
      const match = last7Days.find(
        (d) => d.dateObj.getDate() === txDate.getDate() && d.dateObj.getMonth() === txDate.getMonth()
      );
      if (match) {
        // Menggunakan total_amount atau gross_amount untuk omzet penjualan
        match.revenue += Number(tx.total_amount || tx.gross_amount || 0);
      }
    });

    const maxRevenue = Math.max(...last7Days.map((d) => d.revenue), 1);
    return { days: last7Days, maxRevenue };
  }, [recentTransactions]);

  return (
    <div className="min-h-screen bg-[#F5F8FC] px-4 py-6 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-7 pb-10">

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-blue-600">
              <span>Administration</span>
              <ChevronRight size={14} />
              <span className="text-slate-400">Overview</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Dashboard Admin
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Selamat datang kembali. Pantau pengguna, penyelenggara, event, transaksi, dan pendapatan TicketTixora.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm sm:block">
              <span className="font-medium text-slate-700">
                {new Intl.DateTimeFormat("id-ID", {
                  weekday: "long", day: "2-digit", month: "long", year: "numeric",
                }).format(new Date())}
              </span>
            </div>
            <button
              type="button"
              onClick={() => fetchData(true)}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
              {refreshing ? "Memuat..." : "Perbarui Data"}
            </button>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle size={20} className="shrink-0 text-red-500" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button type="button" onClick={() => fetchData()} className="text-sm font-semibold text-red-600 hover:text-red-800">
              Coba lagi
            </button>
          </div>
        )}

        {/* STATISTIK UTAMA */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Ringkasan Platform</h2>
              <p className="mt-1 text-xs text-slate-500">Statistik utama TicketTixora</p>
            </div>
            <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-600">Overview</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total Pengguna" value={stats.totalUsers.toLocaleString("id-ID")} description="Jumlah akun yang terdaftar" icon={Users} bgSoft="bg-blue-50" colorClass="text-blue-600" loading={loading} href="/admin/users" />
            <StatCard title="Total Event Organizer" value={stats.totalEO.toLocaleString("id-ID")} description="Penyelenggara event terdaftar" icon={Building2} bgSoft="bg-violet-50" colorClass="text-violet-600" loading={loading} href="/admin/eo" />
            <StatCard title="Total Konser" value={stats.totalConcerts.toLocaleString("id-ID")} description="Seluruh event yang tercatat" icon={CalendarDays} bgSoft="bg-amber-50" colorClass="text-amber-600" loading={loading} href="/admin/events" />
            <StatCard title="Komisi Admin" value={formatRupiah(stats.platformRevenue)} description="Pendapatan dari komisi transaksi" icon={Wallet} bgSoft="bg-emerald-50" colorClass="text-emerald-600" loading={loading} href="/admin/revenue" />
          </div>
        </section>

        {/* RINGKASAN TAMBAHAN */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-transform duration-300 group-hover:scale-110">
                <CalendarDays size={19} />
              </div>
              <span className="text-xs font-medium text-slate-400">Event</span>
            </div>
            <p className="mt-4 text-sm font-medium text-slate-500">Event Dipublikasikan</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{loading ? "..." : stats.publishedConcerts.toLocaleString("id-ID")}</p>
            <p className="mt-1 text-xs text-slate-400">Event yang tersedia untuk pengguna</p>
          </div>

          <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-transform duration-300 group-hover:scale-110">
                <Ticket size={19} />
              </div>
              <span className="text-xs font-medium text-slate-400">Transaksi</span>
            </div>
            <p className="mt-4 text-sm font-medium text-slate-500">Transaksi Berhasil</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{loading ? "..." : stats.paidOrders.toLocaleString("id-ID")}</p>
            <p className="mt-1 text-xs text-slate-400">Pesanan dengan pembayaran berhasil</p>
          </div>

          <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition-transform duration-300 group-hover:scale-110">
                <Clock3 size={19} />
              </div>
              <span className="text-xs font-medium text-slate-400">Verifikasi</span>
            </div>
            <p className="mt-4 text-sm font-medium text-slate-500">Pengajuan EO Menunggu</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{loading ? "..." : stats.pendingEO.toLocaleString("id-ID")}</p>
            <p className="mt-1 text-xs text-slate-400">Pengajuan yang belum diproses</p>
          </div>
        </section>

        {/* GRAFIK & TREN */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          
          {/* KIRI: AKTIVITAS PESANAN (DONUT) */}
          <div className="xl:col-span-1">
            <OrderActivity paidOrders={stats.paidOrders} pendingOrders={stats.pendingOrders} loading={loading} />
          </div>

          {/* KANAN: GRAFIK TREN PENJUALAN (BARU, MENGGANTIKAN EVENT PERLU DITINJAU) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <BarChart3 size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Tren Penjualan Tiket</h2>
                  <p className="text-sm text-slate-500">Total omzet 7 hari terakhir</p>
                </div>
              </div>
            </div>
            
            <div className="flex h-56 items-end justify-between gap-2 border-b border-slate-200 pb-2 sm:gap-4">
              {chartData.days.map((day, idx) => {
                const pixelHeight = (day.revenue / chartData.maxRevenue) * 180;
                return (
                  <div key={idx} className="group relative flex flex-1 flex-col items-center justify-end gap-2">
                    <div className="absolute -top-8 hidden whitespace-nowrap rounded bg-slate-800 px-2.5 py-1 text-xs font-medium text-white group-hover:block z-10">
                      {formatRupiah(day.revenue)}
                    </div>
                    <div 
                      className="w-full max-w-[50px] rounded-t-md bg-blue-500 transition-all duration-500 hover:bg-blue-600" 
                      style={{ height: `${Math.max(pixelHeight, 4)}px` }}
                    ></div>
                    <div className="text-center">
                      <p className="text-xs font-semibold text-slate-700">{day.label}</p>
                      <p className="text-[10px] text-slate-400">{day.day}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </section>

        {/* TRANSAKSI TERBARU */}
        <section>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <ReceiptText size={19} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">Transaksi Terbaru</h2>
                </div>
                <p className="mt-2 text-sm text-slate-500">Lima transaksi terakhir yang tercatat.</p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Cari transaksi..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 sm:w-52"
                  />
                </div>
                <Link href="/admin/transactions" className="inline-flex items-center justify-center gap-1 rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-100">
                  Semua Transaksi
                  <ArrowUpRight size={15} />
                </Link>
              </div>
            </div>

            <div className="overflow-x-auto">
              {loading ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3">
                  <LoaderCircle size={27} className="animate-spin text-blue-500" />
                  <p className="text-sm text-slate-400">Memuat transaksi...</p>
                </div>
              ) : filteredTransactions.length === 0 ? (
                <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <ReceiptText size={26} />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-700">Belum ada transaksi yang ditampilkan.</p>
                  <p className="mt-1 text-xs text-slate-400">Transaksi terbaru akan muncul di bagian ini.</p>
                </div>
              ) : (
                <table className="w-full min-w-[680px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Kode</th>
                      <th className="px-5 py-4 font-semibold">Pembeli</th>
                      <th className="px-5 py-4 font-semibold">Konser</th>
                      <th className="px-5 py-4 font-semibold">Total</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTransactions.map((transaction, index) => {
                      const code = transaction.booking_code || transaction.order_code || transaction.order_number || `#${transaction.id || transaction.order_id || index + 1}`;
                      const customer = transaction.customer_name || transaction.user_name || transaction.name || "Pengguna";
                      const total = transaction.total_amount ?? transaction.total ?? transaction.gross_amount ?? 0;

                      return (
                        <tr key={transaction.id || transaction.order_id || code} className="transition-colors hover:bg-blue-50/60">
                          <td className="whitespace-nowrap px-5 py-4">
                            <p className="text-sm font-bold text-blue-700">{code}</p>
                            <p className="mt-1 text-xs text-slate-400">{formatTanggal(transaction.created_at)}</p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-slate-700">{customer}</p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="max-w-[170px] truncate text-sm text-slate-600">{transaction.concert_title || "-"}</p>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-sm font-bold text-slate-800">
                            {formatRupiah(total)}
                          </td>
                          <td className="px-5 py-4">
                            <span className="inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-transform hover:scale-105" style={{ backgroundColor: '#f1f5f9', color: '#334155' }}>
                              {formatStatus(transaction.status)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
            <div className="border-t border-slate-100 px-5 py-4">
              <p className="text-xs text-slate-400">Menampilkan maksimal lima transaksi terbaru.</p>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <div className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>TicketTixora Administration Dashboard</p>
          <p>Panel pengelolaan platform TicketTixora</p>
        </div>
      </div>
    </div>
  );
}