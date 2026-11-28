"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  MapPin,
  Ticket,
  TrendingUp,
  ArrowRight,
  Music2,
  LoaderCircle,
  AlertCircle,
  QrCode,
  Wallet,
  BarChart3,
  PlusCircle,
} from "lucide-react";
import { eoApi, API_BASE } from "@/lib/api";

const SERVER_URL = API_BASE.replace(/\/api\/?$/, "");

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getImageUrl(path) {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${SERVER_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

function getStatusStyle(status) {
  const styles = {
    DRAFT: "bg-slate-100 text-slate-600 border border-slate-200",
    PUBLISHED: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    ONGOING: "bg-violet-50 text-violet-700 border border-violet-200",
    COMPLETED: "bg-slate-100 text-slate-600 border border-slate-200",
    CANCELLED: "bg-rose-50 text-rose-700 border border-rose-200",
    PENDING: "bg-amber-50 text-amber-700 border border-amber-200",
    PAID: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    VALID: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    CHECKED_IN: "bg-violet-50 text-violet-700 border border-violet-200",
  };
  return styles[status] || "bg-slate-100 text-slate-600 border border-slate-200";
}

function getStatusLabel(status) {
  const labels = {
    DRAFT: "Draft",
    PUBLISHED: "Publik",
    ONGOING: "Berlangsung",
    COMPLETED: "Selesai",
    CANCELLED: "Batal",
    PENDING: "Pending",
    PAID: "Lunas",
    VALID: "Aktif",
    CHECKED_IN: "Check-In",
  };
  return labels[status] || status || "-";
}

export default function EODashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [concerts, setConcerts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setTimeout(() => setMounted(true), 50);

    let isMounted = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [dashboardResult, concertResult, orderResult] = await Promise.all([
          eoApi.getDashboard(),
          eoApi.getConcerts(),
          eoApi.getOrders(),
        ]);

        if (!isMounted) return;

        // Memastikan data terbaca dari properti "data" pada response API
        const dashboardData = dashboardResult?.data || dashboardResult || {};
        const concertData = concertResult?.data || concertResult?.concerts || [];
        const orderData = orderResult?.data || orderResult?.orders || [];

        setDashboard(dashboardData);
        setConcerts(Array.isArray(concertData) ? concertData : []);
        setOrders(Array.isArray(orderData) ? orderData : []);
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Gagal memuat data dashboard EO");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  // PERBAIKAN: Membaca data statistik dari respons yang baru
  const statistics = dashboard?.statistics || {};
  const recentOrders = dashboard?.recentOrders || orders.slice(0, 5) || [];
  
  // PERBAIKAN: Mengambil upcomingConcerts dari backend (salesProgress), 
  // jika kosong gunakan data dari API concerts
  const upcomingConcerts =
    dashboard?.upcomingConcerts ||
    concerts
      .filter((c) => c.status === "PUBLISHED" || c.status === "ONGOING")
      .slice(0, 3) ||
    [];

  const statCards = [
    {
      label: "Total Pendapatan",
      // PERBAIKAN: Membaca format 'totalRevenue' dari backend
      value: formatRupiah(statistics.totalRevenue || 0),
      icon: Wallet,
      color: "#C7A568",
      iconBg: "bg-[#F9F6F0]",
      iconHover: "group-hover:bg-[#C7A568] group-hover:text-white",
      isRevenue: true,
    },
    {
      label: "Tiket Terjual",
      // PERBAIKAN: Membaca format 'totalTicketsSold' dari backend
      value: statistics.totalTicketsSold || 0,
      icon: Ticket,
      color: "#C7A568",
      iconBg: "bg-[#F9F6F0]",
      iconHover: "group-hover:bg-[#C7A568] group-hover:text-white",
    },
    {
      label: "Total Pesanan",
      // PERBAIKAN: Membaca format 'totalOrders' dari backend
      value: statistics.totalOrders || 0,
      icon: TrendingUp,
      color: "#C7A568",
      iconBg: "bg-[#F9F6F0]",
      iconHover: "group-hover:bg-[#C7A568] group-hover:text-white",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F6F9]">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#21152B] shadow-lg shadow-purple-950/20">
            <LoaderCircle size={28} className="animate-spin text-[#C7A568]" />
          </div>
          <p className="text-sm font-medium animate-pulse text-slate-500">
            Menyiapkan dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F9] pb-12 pt-20 lg:pt-8">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 xl:px-8">
        
        {/* Header Section dengan Gambar Latar Belakang */}
        <section 
          className={`relative mb-7 overflow-hidden rounded-3xl transition-all duration-700 ease-out ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          {/* Gambar Latar Belakang */}
          <div className="absolute inset-0">
            <img 
              src="https://images.unsplash.com/photo-1540039155732-684736882263?q=80&w=2000&auto=format&fit=crop" 
              alt="Concert Background" 
              className="h-full w-full object-cover object-center"
            />
            {/* Overlay Gelap agar Teks Terbaca */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#1A1025]/95 via-[#1A1025]/80 to-transparent"></div>
          </div>

          <div className="relative z-10 flex flex-col justify-between gap-6 p-8 sm:p-10 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <div className="mb-3 h-1 w-12 rounded-full bg-[#C7A568]"></div>
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
                Selamat Datang, Organizer
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                Berikut adalah ringkasan aktivitas dan performa penjualan tiket event Anda. Pantau terus perkembangan konser Anda di sini.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/eo/scan"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#C7A568]/50 bg-[#1A1025]/50 px-5 py-3 text-sm font-semibold text-[#C7A568] backdrop-blur-sm transition-all hover:bg-[#C7A568] hover:text-[#1A1025]"
              >
                <QrCode size={18} />
                Scan Tiket
              </Link>
              <Link
                href="/eo/concerts/create"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C7A568] px-5 py-3 text-sm font-semibold text-[#1A1025] shadow-lg shadow-[#C7A568]/20 transition-all hover:bg-[#D4B67A] hover:-translate-y-0.5"
              >
                <PlusCircle size={18} />
                Buat Konser
              </Link>
            </div>
          </div>
        </section>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 animate-in fade-in slide-in-from-top-2">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Gagal memuat sebagian data</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Statistics Cards */}
        <section className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {statCards.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className={`group relative overflow-hidden rounded-2xl border border-[#E8E3ED] bg-white p-5 transition-all duration-500 ease-out hover:-translate-y-1 hover:border-[#C7A568]/50 hover:shadow-lg hover:shadow-[#C7A568]/10 ${
                  mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                }`}
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-500">{item.label}</p>
                    <p className={`mt-2 font-bold tracking-tight text-[#25182F] ${item.isRevenue ? "break-words text-2xl" : "text-3xl"}`}>
                      {item.value}
                    </p>
                  </div>
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${item.iconBg} ${item.iconHover}`}>
                    <Icon size={24} className="transition-transform duration-300 group-hover:scale-110" />
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Main Content Layout */}
        <div className="space-y-8">
          
          {/* Concerts Section */}
          <section 
            className={`transition-all duration-700 ease-out delay-150 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#261930]">Konser Aktif</h2>
                <p className="mt-1 text-sm text-slate-500">Pantau event Anda yang sedang berjalan.</p>
              </div>
              <Link href="/eo/concerts" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#96733E] transition hover:bg-[#F6EFDF]">
                Lihat Semua <ArrowRight size={16} />
              </Link>
            </div>

            {upcomingConcerts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D9D1E2] bg-white px-6 py-12 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F9F6F0] text-[#C7A568]">
                  <Music2 size={26} />
                </div>
                <h3 className="font-semibold text-[#2A1D34]">Belum ada konser aktif</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Konser yang sedang berjalan atau sudah dipublikasikan akan muncul di sini.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 lg:grid-cols-3">
                {upcomingConcerts.map((concert) => {
                  const image = getImageUrl(concert.image_url);
                  
                  // PERBAIKAN: Menangkap properti 'sold' dari salesProgress backend, atau 'tickets_sold' dari list concert
                  const sold = concert.sold ?? concert.tickets_sold ?? 0;
                  // PERBAIKAN: Menangkap properti 'capacity' dari salesProgress backend, atau 'quota' dari list concert
                  const quota = concert.capacity ?? concert.quota ?? concert.available_tickets ?? 0;
                  
                  const percent = quota > 0 ? Math.min(100, Math.round((sold / quota) * 100)) : 0;

                  return (
                    <Link
                      href={`/eo/concerts/${concert.id}`}
                      key={concert.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8E3ED] bg-white transition-all duration-300 hover:border-[#C7A568]/60 hover:shadow-lg hover:shadow-[#C7A568]/10"
                    >
                      {/* Poster Image */}
                      <div className="relative h-48 w-full overflow-hidden bg-[#F0ECF4]">
                        {image ? (
                          <img
                            src={image}
                            alt={concert.event || concert.title || "Konser"}
                            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#25182F] to-[#4C365E] text-[#C7A568]">
                            <Music2 size={34} />
                          </div>
                        )}
                        <span className={`absolute left-3 top-3 rounded-md px-2.5 py-1 text-[10px] font-semibold shadow-sm backdrop-blur-md ${getStatusStyle(concert.status)}`}>
                          {getStatusLabel(concert.status)}
                        </span>
                      </div>

                      {/* Details */}
                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <h3 className="line-clamp-2 text-base font-bold leading-6 text-[#261930] transition-colors group-hover:text-[#96733E]">
                            {/* Kadang dari dashboard propertinya 'event', dari list concert propertinya 'title' */}
                            {concert.event || concert.title || "Judul Konser"}
                          </h3>
                          <p className="mt-1 text-sm text-slate-500">
                            {concert.artist || "Artis tidak diketahui"}
                          </p>
                          
                          <div className="mt-3 flex flex-col gap-2 text-xs text-slate-500">
                            <span className="flex items-center gap-1.5">
                              <CalendarDays size={14} className="shrink-0 text-[#C7A568]" />
                              {formatDate(concert.event_date)}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <MapPin size={14} className="shrink-0 text-[#C7A568]" />
                              <span className="line-clamp-1">{concert.venue || concert.location || "-"}</span>
                            </span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="mt-5">
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="text-slate-500">
                              Terjual <strong className="text-[#261930]">{sold}</strong>
                            </span>
                            <span className="font-semibold text-[#96733E]">
                              {percent}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F0EDF3]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#B99A61] to-[#C7A568] transition-all duration-1000 ease-out"
                              style={{ width: mounted ? `${percent}%` : '0%' }}
                            />
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Orders Section */}
          <section 
            className={`transition-all duration-700 ease-out delay-300 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#261930]">Pesanan Terbaru</h2>
                <p className="mt-1 text-sm text-slate-500">Transaksi tiket yang baru masuk.</p>
              </div>
              <Link href="/eo/orders" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#96733E] transition hover:bg-[#F6EFDF]">
                Lihat Semua <ArrowRight size={16} />
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#E8E3ED] bg-white px-5 py-12 text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F9F6F0] text-[#C7A568]">
                  <BarChart3 size={26} />
                </div>
                <p className="font-semibold text-[#2A1D34]">Belum ada pesanan</p>
                <p className="mt-1 text-sm text-slate-500">Transaksi tiket pelanggan akan muncul di sini.</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-[#E8E3ED] bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="border-b border-[#EAE5EF] bg-[#FAF9FB]">
                      <tr>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500">Pembeli</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500">Konser</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500">Total</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EDF3]">
                      {recentOrders.map((order) => {
                        // PERBAIKAN: Menangkap berbagai kemungkinan nama dari backend (customer_name atau customer)
                        const buyerName = order.customer_name || order.customer || order.user_name || "Pelanggan";
                        const initial = buyerName.charAt(0).toUpperCase();
                        
                        // PERBAIKAN: Menangkap properti total_amount atau total
                        const totalAmount = order.total_amount ?? order.total ?? 0;
                        
                        // PERBAIKAN: Menangkap properti concert_title atau event
                        const eventTitle = order.concert_title || order.event || "-";
                        
                        // PERBAIKAN: Menangkap properti created_at atau date
                        const orderDate = order.created_at || order.date;

                        return (
                          <tr key={order.id} className="transition-colors hover:bg-[#FAF9FB]">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F9F6F0] text-sm font-bold text-[#96733E]">
                                  {initial}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#2A1D34]">{buyerName}</p>
                                  <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                                    {order.booking_code || `ORD-${order.id}`}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <p className="max-w-[250px] truncate font-medium text-slate-700">{eventTitle}</p>
                              <p className="mt-1 text-xs text-slate-400">{formatDate(orderDate)}</p>
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 font-semibold text-[#2A1D34]">
                              {formatRupiah(totalAmount)}
                            </td>
                            <td className="whitespace-nowrap px-6 py-4">
                              <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${getStatusStyle(order.status)}`}>
                                {getStatusLabel(order.status)}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

        </div>
      </div>
    </div>
  );
}