"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  Ticket,
  Users,
  Wallet,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import { eoApi } from "@/lib/api";

export default function TiketTerjualPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  // Ambil data pesanan/penjualan
  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await eoApi.getOrders();
      const data = res.data || res;
      // Filter hanya yang lunas/aktif
      const validOrders = Array.isArray(data) 
        ? data.filter(o => ["PAID", "VALID", "CHECKED_IN"].includes(o.status))
        : [];
      setOrders(validOrders);
    } catch (err) {
      setError(err.message || "Gagal memuat data tiket terjual.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Filter berdasarkan pencarian
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const keyword = search.toLowerCase();
      return (
        (order.customer_name || "").toLowerCase().includes(keyword) ||
        (order.concert_title || "").toLowerCase().includes(keyword) ||
        (order.booking_code || "").toLowerCase().includes(keyword)
      );
    });
  }, [orders, search]);

  // Hitung Statistik
  const totalRevenue = filteredOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const totalTicketsSold = filteredOrders.length;
  const totalBuyers = new Set(filteredOrders.map(o => o.customer_name || o.user_name)).size;

  // ==========================================
  // DATA UNTUK DIAGRAM BULANAN
  // ==========================================
  const monthlyData = useMemo(() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"];
    const currentYear = new Date().getFullYear();
    const data = Array(12).fill(0);

    filteredOrders.forEach((order) => {
      if (order.created_at) {
        const date = new Date(order.created_at);
        if (date.getFullYear() === currentYear) {
          data[date.getMonth()] += Number(order.total_amount || 0);
        }
      }
    });

    return months.map((month, index) => ({
      label: month,
      value: data[index],
    }));
  }, [filteredOrders]);

  // Cari nilai maksimum untuk skala grafik
  const maxValue = Math.max(...monthlyData.map((d) => d.value), 1000000); // Minimal 1 juta untuk skala awal

  // Generate SVG Path untuk Chart
  const chartWidth = 800;
  const chartHeight = 200;
  const paddingX = 40;
  const paddingY = 20;
  
  const points = monthlyData.map((d, i) => {
    const x = paddingX + (i * (chartWidth - paddingX * 2)) / 11;
    const y = chartHeight - paddingY - (d.value / maxValue) * (chartHeight - paddingY * 2);
    return { x, y, ...d };
  });

  // Buat path kurva mulus (menggunakan bezier sederhana)
  const linePath = points.map((p, i) => {
    if (i === 0) return `M ${p.x},${p.y}`;
    const prev = points[i - 1];
    const cp1x = prev.x + (p.x - prev.x) / 2;
    const cp2x = prev.x + (p.x - prev.x) / 2;
    return `C ${cp1x},${prev.y} ${cp2x},${p.y} ${p.x},${p.y}`;
  }).join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x},${chartHeight - paddingY} L ${points[0].x},${chartHeight - paddingY} Z`;

  const formatRupiah = (value) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(value) || 0);
  };

  const formatDate = (date) => {
    if (!date) return "-";
    const d = new Date(date);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12 pt-6">
      
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/organizer/tiket"
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#7541A6] transition-colors"
          >
            <ArrowLeft size={16} />
            Kembali ke Menu Tiket
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Laporan Tiket Terjual
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau transaksi dan tren penjualan tiket per bulan.
          </p>
        </div>

        <button
          onClick={fetchOrders}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh Data
        </button>
      </div>

      {/* STATISTIK RINGKASAN */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-[#C29B4F]/50 hover:shadow-lg">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Wallet size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Pendapatan</p>
              <p className="mt-1 text-2xl font-black text-slate-900">{formatRupiah(totalRevenue)}</p>
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-[#C29B4F]/50 hover:shadow-lg">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F4EFFA] text-[#7541A6]">
              <Ticket size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Tiket Terjual</p>
              <p className="mt-1 text-2xl font-black text-slate-900">{totalTicketsSold}</p>
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-[#C29B4F]/50 hover:shadow-lg">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Pembeli</p>
              <p className="mt-1 text-2xl font-black text-slate-900">{totalBuyers}</p>
            </div>
          </div>
        </div>
      </div>

      {/* DIAGRAM PENJUALAN BULANAN */}
      {!loading && !error && orders.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <TrendingUp size={20} className="text-[#7541A6]" />
                Tren Penjualan Tahunan ({new Date().getFullYear()})
              </h2>
              <p className="mt-1 text-sm text-slate-500">Grafik pendapatan tiket dari bulan ke bulan.</p>
            </div>
          </div>

          {/* Custom SVG Chart */}
          <div className="relative w-full overflow-hidden">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto min-w-[600px]">
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7541A6" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#7541A6" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Garis Panduan Horizontal */}
              {[0, 1, 2, 3].map((i) => (
                <line
                  key={i}
                  x1={paddingX}
                  y1={paddingY + (i * (chartHeight - paddingY * 2)) / 3}
                  x2={chartWidth - paddingX}
                  y2={paddingY + (i * (chartHeight - paddingY * 2)) / 3}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              ))}

              {/* Area Grafik */}
              <path d={areaPath} fill="url(#areaGradient)" />

              {/* Garis Grafik */}
              <path d={linePath} fill="none" stroke="#7541A6" strokeWidth="3" strokeLinecap="round" />

              {/* Titik dan Label */}
              {points.map((p, i) => (
                <g key={i}>
                  <circle cx={p.x} cy={p.y} r="4" fill="#fff" stroke="#7541A6" strokeWidth="2" />
                  <text
                    x={p.x}
                    y={chartHeight - 2}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#64748B"
                    fontWeight="600"
                  >
                    {p.label}
                  </text>
                  {/* Tooltip nilai jika hover (opsional, menggunakan title di SVG) */}
                  <title>{`${p.label}: ${formatRupiah(p.value)}`}</title>
                </g>
              ))}
            </svg>
          </div>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          <AlertCircle size={20} className="shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* TABEL DATA */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        
        {/* Toolbar Pencarian */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-slate-900">Riwayat Transaksi</h2>
          <div className="relative w-full sm:w-72">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama, kode booking, atau event..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#7541A6] focus:bg-white focus:ring-4 focus:ring-[#7541A6]/10"
            />
          </div>
        </div>

        {/* Tabel */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <RefreshCw size={32} className="animate-spin mb-4 text-[#7541A6]" />
              <p>Memuat data transaksi...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 text-slate-300">
                <Ticket size={32} />
              </div>
              <p className="text-lg font-bold text-slate-700">Belum ada tiket terjual</p>
              <p className="mt-1 text-sm text-slate-500">
                Transaksi yang berhasil dibayar akan muncul di sini.
              </p>
            </div>
          ) : (
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Kode Booking</th>
                  <th className="px-6 py-4 font-semibold">Pembeli</th>
                  <th className="px-6 py-4 font-semibold">Event</th>
                  <th className="px-6 py-4 font-semibold">Tanggal Beli</th>
                  <th className="px-6 py-4 font-semibold">Total</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const buyerName = order.customer_name || order.user_name || "Pelanggan";
                  const initial = buyerName.charAt(0).toUpperCase();

                  return (
                    <tr key={order.id} className="transition-colors hover:bg-slate-50/50">
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded">
                          {order.booking_code || `ORD-${order.id}`}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4EFFA] text-xs font-bold text-[#7541A6]">
                            {initial}
                          </div>
                          <span className="font-semibold text-slate-800">{buyerName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="max-w-[200px] truncate font-medium text-slate-700">
                          {order.concert_title || "-"}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {formatDate(order.created_at)}
                      </td>
                      <td className="px-6 py-4 font-bold text-[#7541A6]">
                        {formatRupiah(order.total_amount)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                          <CheckCircle2 size={12} /> Lunas
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}