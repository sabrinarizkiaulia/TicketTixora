
"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  CalendarDays,
  MapPin,
  Ticket,
  ArrowRight,
  Music2,
  LoaderCircle,
  AlertCircle,
  QrCode,
  Wallet,
  PlusCircle,
  ShoppingBag,
  BarChart3,
  Layers,
  PieChart,
} from "lucide-react";
import { eoApi } from "@/lib/api";

// ============================================
// FORMAT RUPIAH DAN TANGGAL
// ============================================

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatShortRupiah = (value) => {
  const num = Number(value || 0);

  if (num >= 1000000000)
    return `Rp ${(num / 1000000000).toFixed(1)} M`;

  if (num >= 1000000)
    return `Rp ${(num / 1000000).toFixed(1)} jt`;

  if (num >= 1000)
    return `Rp ${(num / 1000).toFixed(1)} rb`;

  return `Rp ${num}`;
};

const formatDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// ============================================
// NORMALISASI RESPONSE API
// ============================================

const getArrayResponse = (response, key) => {
  const list =
    response?.data?.data ??
    response?.data?.[key] ??
    response?.data ??
    response?.[key] ??
    response ??
    [];

  return Array.isArray(list) ? list : [];
};

const getDashboardResponse = (response) => {
  return (
    response?.data?.data ??
    response?.data ??
    response ??
    {}
  );
};

// ============================================
// STATUS
// ============================================

const getStatusStyle = (status) => {
  const styles = {
    DRAFT: "bg-slate-100 text-slate-600 border border-slate-200",
    PUBLISHED: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    ONGOING: "bg-amber-50 text-amber-700 border border-amber-200",
    COMPLETED: "bg-slate-100 text-slate-600 border border-slate-200",
    CANCELLED: "bg-rose-50 text-rose-700 border border-rose-200",
    PENDING: "bg-amber-50 text-amber-700 border border-amber-200",
    PAID: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  };

  return (
    styles[String(status || "").toUpperCase()] ||
    "bg-slate-100 text-slate-600 border border-slate-200"
  );
};

const getStatusLabel = (status) => {
  const labels = {
    DRAFT: "Draft",
    PUBLISHED: "Published",
    ONGOING: "Berlangsung",
    COMPLETED: "Selesai",
    CANCELLED: "Batal",
    PENDING: "Pending",
    PAID: "Lunas",
  };

  const normalized = String(status || "").toUpperCase();

  return labels[normalized] || status || "-";
};

// ============================================
// LOADING
// ============================================

function DashboardLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB]">
      <div className="flex flex-col items-center gap-4">
        <LoaderCircle
          size={36}
          className="animate-spin text-[#7541A6]"
        />

        <p className="animate-pulse text-sm font-medium text-slate-500">
          Menyiapkan dashboard...
        </p>
      </div>
    </div>
  );
}

// ============================================
// ERROR
// ============================================

function DashboardError({ message }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] p-4">
      <div className="w-full max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <AlertCircle
          size={42}
          className="mx-auto mb-4 text-rose-500"
        />

        <h2 className="text-xl font-bold text-slate-800">
          Gagal Memuat Dashboard
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          {message}
        </p>

        <button
          onClick={() => window.location.reload()}
          className="mt-6 rounded-xl bg-[#7541A6] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#60358b]"
        >
          Coba Lagi
        </button>

        <Link
          href="/login"
          className="mt-3 block text-sm font-semibold text-slate-400 hover:text-slate-600"
        >
          Login Ulang
        </Link>
      </div>
    </div>
  );
}

// ============================================
// MAIN DASHBOARD
// ============================================

export default function EODashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [concerts, setConcerts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // FETCH DATA
  // ==========================================

  useEffect(() => {
    let isMounted = true;

    async function loadDashboardData() {
      setLoading(true);
      setError("");

      try {
        const results = await Promise.allSettled([
          eoApi.getDashboard(),
          eoApi.getConcerts(),
          eoApi.getOrders(),
        ]);

        if (!isMounted) return;

        const [dashResult, concertResult, orderResult] = results;

        // --------------------------------------
        // DATA DASHBOARD
        // --------------------------------------

        if (dashResult.status === "fulfilled") {
          const dashboardData = getDashboardResponse(
            dashResult.value
          );

          setDashboard(dashboardData);
        } else {
          console.error(
            "Gagal mengambil dashboard:",
            dashResult.reason
          );
        }

        // --------------------------------------
        // DATA EVENT
        // --------------------------------------

        if (concertResult.status === "fulfilled") {
          setConcerts(
            getArrayResponse(
              concertResult.value,
              "concerts"
            )
          );
        } else {
          console.error(
            "Gagal mengambil event:",
            concertResult.reason
          );
        }

        // --------------------------------------
        // DATA PESANAN
        // --------------------------------------

        if (orderResult.status === "fulfilled") {
          setOrders(
            getArrayResponse(
              orderResult.value,
              "orders"
            )
          );
        } else {
          console.error(
            "Gagal mengambil pesanan:",
            orderResult.reason
          );
        }

        // --------------------------------------
        // CEK APAKAH SEMUA API GAGAL
        // --------------------------------------

        const allFailed = results.every(
          (result) => result.status === "rejected"
        );

        if (allFailed) {
          setError(
            "Semua data dashboard gagal dimuat. Periksa koneksi backend, endpoint API, dan token login."
          );
        }
      } catch (err) {
        console.error("Error dashboard:", err);

        if (isMounted) {
          setError(
            err.message ||
              "Terjadi kesalahan saat memuat dashboard."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  // ==========================================
  // STATISTIK DASHBOARD
  // ==========================================

  const stats = dashboard?.statistics || {};
  const balance = dashboard?.balance || {};

  const paidOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          String(order.status || "").toUpperCase() === "PAID"
      ),
    [orders]
  );

  // ==========================================
  // SUMBER KEUANGAN RESMI DARI BACKEND
  // ==========================================

  // Jangan menghitung pendapatan dari ticket_orders.
  // Gunakan order_revenues melalui getEOFinancialSummary.
  const totalRevenue = Number(
    balance.total_gross ?? 0
  );

  const platformFee = Number(
    balance.platform_fee ?? 0
  );

  const netRevenue = Number(
    balance.total_net ?? 0
  );

  const totalWithdrawn = Number(
    balance.total_withdrawn ?? 0
  );

  const pendingWithdrawal = Number(
    balance.pending_withdrawal ?? 0
  );

  const availableBalance = Number(
    balance.available_to_withdraw ?? 0
  );

  const totalEvents =
    stats.totalEvents ??
    stats.total_events ??
    dashboard?.concerts?.total_concerts ??
    concerts.length;

  // ==========================================
  // JUMLAH TIKET TERJUAL
  // ==========================================

  const totalTicketsSold = useMemo(() => {
    const ticketStats = dashboard?.tickets || {};

    if (ticketStats.total_tickets !== undefined) {
      return Number(ticketStats.total_tickets || 0);
    }

    if (stats.totalTicketsSold !== undefined) {
      return Number(stats.totalTicketsSold || 0);
    }

    if (stats.total_tickets_sold !== undefined) {
      return Number(stats.total_tickets_sold || 0);
    }

    return paidOrders.reduce(
      (sum, order) =>
        sum + Number(
          order.total_tickets ??
          order.quantity ??
          0
        ),
      0
    );
  }, [dashboard, stats, paidOrders]);

  // ==========================================
  // TOTAL PESANAN
  // ==========================================

  const totalOrders =
    dashboard?.orders?.total_orders ??
    stats.totalOrders ??
    stats.total_orders ??
    orders.length;

  // ==========================================
  // GRAFIK PENJUALAN MINGGUAN
  // ==========================================

  const chartData = useMemo(() => {
    const days = [
      "Sen",
      "Sel",
      "Rab",
      "Kam",
      "Jum",
      "Sab",
      "Min",
    ];

    const result = days.map((day) => ({
      day,
      value: 0,
    }));

    const now = new Date();
    const startOfWeek = new Date(now);

    const dayOfWeek =
      now.getDay() === 0 ? 6 : now.getDay() - 1;

    startOfWeek.setDate(
      now.getDate() - dayOfWeek
    );

    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    paidOrders.forEach((order) => {
      const dateString =
        order.paid_at ||
        order.created_at ||
        order.date ||
        order.tanggal ||
        order.order_date ||
        order.waktu ||
        order.createdAt;

      if (!dateString) return;

      const orderDate = new Date(dateString);

      if (
        Number.isNaN(orderDate.getTime()) ||
        orderDate < startOfWeek ||
        orderDate >= endOfWeek
      ) {
        return;
      }

      const jsDay = orderDate.getDay();
      const mappedIndex = jsDay === 0 ? 6 : jsDay - 1;

      result[mappedIndex].value += Number(
        order.total_tickets ??
        order.quantity ??
        0
      );
    });

    return result;
  }, [paidOrders]);

  const maxChartValue = Math.max(
    ...chartData.map((item) => item.value),
    10
  );

  // ==========================================
  // AKTIVITAS TERBARU
  // ==========================================

  const recentActivities = useMemo(() => {
    const activities = [];

    orders.slice(0, 2).forEach((order) => {
      activities.push({
        type: "order",
        title: "Pesanan masuk",
        desc: `${order.booking_code || "Order"} oleh ${
          order.customer_name ||
          order.user_name ||
          "Pembeli"
        }`,
        time:
          order.paid_at ||
          order.created_at ||
          order.date ||
          new Date(),
        icon: ShoppingBag,
        color: "text-emerald-600 bg-emerald-50",
      });
    });

    concerts.slice(0, 2).forEach((concert) => {
      activities.push({
        type: "concert",
        title: "Event terdaftar",
        desc:
          concert.title ||
          concert.event ||
          "Event baru",
        time:
          concert.created_at ||
          concert.date ||
          new Date(),
        icon: Music2,
        color: "text-blue-600 bg-blue-50",
      });
    });

    return activities
      .sort(
        (a, b) =>
          new Date(b.time).getTime() -
          new Date(a.time).getTime()
      )
      .slice(0, 3);
  }, [orders, concerts]);

  // ==========================================
  // EVENT TERDEKAT
  // ==========================================

  const upcomingEvent = useMemo(() => {
    const now = new Date();

    return (
      concerts
        .filter((concert) => {
          const date = new Date(
            concert.event_date || concert.date
          );

          return (
            !Number.isNaN(date.getTime()) &&
            date >= now
          );
        })
        .sort(
          (a, b) =>
            new Date(a.event_date || a.date) -
            new Date(b.event_date || b.date)
        )[0] || null
    );
  }, [concerts]);

  // ==========================================
  // LOADING DAN ERROR
  // ==========================================

  if (loading) {
    return <DashboardLoading />;
  }

  if (error) {
    return <DashboardError message={error} />;
  }

  // ==========================================
  // TAMPILAN DASHBOARD
  // ==========================================

  return (
    <div className="min-h-screen bg-[#F8F9FB] px-4 pb-12 pt-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="mb-8 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-[#7541A6]">
                <Layers size={18} />
              </span>

              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7541A6]">
                Organizer Panel
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-tight text-slate-800 sm:text-4xl">
              Halo, Organizer!
            </h1>

            <p className="mt-2 max-w-xl text-sm font-medium text-slate-500">
              Berikut adalah ringkasan performa event
              dan penjualan tiket Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/organizer/check-in"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-[#7541A6]"
            >
              <QrCode size={18} />
              Scan E-Tiket
            </Link>

            <Link
              href="/organizer/events/tambah"
              className="inline-flex items-center gap-2 rounded-xl bg-[#7541A6] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-purple-500/30 transition hover:-translate-y-0.5 hover:bg-[#60358b]"
            >
              <PlusCircle size={18} />
              Tambah Event
            </Link>
          </div>
        </div>

        {/* STATISTIK */}

        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Event",
              value: totalEvents,
              icon: Music2,
              sub: "Event yang dikelola",
              color: "text-blue-600",
              bg: "bg-blue-50",
            },
            {
              label: "Tiket Terjual",
              value: totalTicketsSold,
              icon: Ticket,
              sub: "Total tiket terjual",
              color: "text-[#7541A6]",
              bg: "bg-purple-50",
            },
            {
              label: "Total Pesanan",
              value: totalOrders,
              icon: ShoppingBag,
              sub: "Pesanan masuk",
              color: "text-amber-600",
              bg: "bg-amber-50",
            },
            {
              label: "Pendapatan Kotor",
              value: formatShortRupiah(totalRevenue),
              icon: Wallet,
              sub: "Transaksi berhasil",
              color: "text-emerald-600",
              bg: "bg-emerald-50",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#7541A6]/10"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {item.label}
                  </p>

                  <p className="mt-2 text-3xl font-black text-slate-800">
                    {item.value}
                  </p>

                  <p className="mt-1 text-[11px] font-semibold text-slate-500">
                    {item.sub}
                  </p>
                </div>

                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl ${item.bg} ${item.color} transition-transform group-hover:scale-110`}
                >
                  <item.icon size={26} />
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* RINGKASAN KOMISI */}

        <section className="mb-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-[#7541A6]">
                  <PieChart size={28} />
                </div>

                <div>
                  <h2 className="text-xl font-black text-slate-800">
                    Ringkasan Komisi
                  </h2>

                  <p className="mt-1 text-sm font-medium text-slate-500">
                    Rincian pendapatan kotor dan bersih Anda.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:gap-8">
                <div>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Pendapatan Kotor
                  </p>

                  <p className="text-lg font-black text-slate-800">
                    {formatRupiah(totalRevenue)}
                  </p>
                </div>

                <div className="hidden w-px bg-slate-200 sm:block" />

                <div>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Komisi Platform
                  </p>

                  <p className="text-lg font-black text-rose-500">
                    -{formatRupiah(platformFee)}
                  </p>
                </div>

                <div className="hidden w-px bg-slate-200 sm:block" />

                <div>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                    Pendapatan Bersih
                  </p>

                  <p className="text-lg font-black text-emerald-600">
                    {formatRupiah(netRevenue)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-slate-400">
                  Penarikan berhasil
                </p>
                <p className="mt-1 text-base font-bold text-slate-700">
                  {formatRupiah(totalWithdrawn)}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-400">
                  Penarikan menunggu
                </p>
                <p className="mt-1 text-base font-bold text-amber-600">
                  {formatRupiah(pendingWithdrawal)}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-400">
                  Saldo tersedia
                </p>
                <p className="mt-1 text-base font-black text-emerald-600">
                  {formatRupiah(availableBalance)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* GRAFIK PENJUALAN */}

        <section className="mb-8 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-800">
                Statistik Penjualan Tiket
              </h2>

              <p className="mt-1 text-xs font-medium text-slate-500">
                Jumlah tiket terjual per hari pada minggu ini
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-[#7541A6]">
              <BarChart3 size={20} />
            </div>
          </div>

          <div className="relative h-64 w-full border-b border-slate-100 pb-4">
            <div className="absolute inset-0 flex flex-col justify-between pb-4">
              {[
                maxChartValue,
                Math.round(maxChartValue * 0.75),
                Math.round(maxChartValue * 0.5),
                Math.round(maxChartValue * 0.25),
                0,
              ].map((value, index) => (
                <div
                  key={index}
                  className="flex w-full items-center gap-4"
                >
                  <span className="w-8 text-right text-[10px] font-bold text-slate-400">
                    {value}
                  </span>

                  <div className="h-px flex-1 bg-slate-100" />
                </div>
              ))}
            </div>

            <div className="absolute inset-0 flex items-end justify-between gap-2 pb-4 pl-12 sm:gap-4">
              {chartData.map((item) => {
                const heightPercent =
                  (item.value / maxChartValue) * 100;

                return (
                  <div
                    key={item.day}
                    className="group relative flex h-full w-full flex-col items-center justify-end"
                  >
                    <div className="absolute -top-8 z-10 rounded-lg bg-slate-800 px-2 py-1 text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
                      {item.value} Tiket
                    </div>

                    <div
                      className="w-full max-w-[48px] rounded-t-lg bg-gradient-to-t from-[#7541A6] to-[#A875D4] transition-all duration-700 group-hover:opacity-80"
                      style={{
                        height: `${Math.max(2, heightPercent)}%`,
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 pl-12 sm:gap-4">
            {chartData.map((item) => (
              <span
                key={item.day}
                className="w-full text-center text-xs font-bold text-slate-500"
              >
                {item.day}
              </span>
            ))}
          </div>
        </section>

        {/* EVENT YANG DIKELOLA */}

        <section className="mb-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-black text-slate-800">
              Event yang Dikelola
            </h2>

            <Link
              href="/organizer/events"
              className="inline-flex items-center gap-1 text-sm font-bold text-[#7541A6] hover:text-[#60358b]"
            >
              Lihat Semua
              <ArrowRight size={14} />
            </Link>
          </div>

          {concerts.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {concerts.slice(0, 3).map((concert) => {
                const sold = Number(
                  concert.sold ||
                  concert.tickets_sold ||
                  0
                );

                const capacity = Number(
                  concert.capacity ||
                  concert.quota ||
                  concert.available_tickets ||
                  0
                );

                const percent =
                  capacity > 0
                    ? Math.min(
                        100,
                        Math.round((sold / capacity) * 100)
                      )
                    : 0;

                return (
                  <div
                    key={concert.id}
                    className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="p-6">
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <span
                          className={`rounded-lg px-3 py-1 text-[10px] font-bold ${getStatusStyle(
                            concert.status
                          )}`}
                        >
                          {getStatusLabel(concert.status)}
                        </span>

                        <span className="text-xs font-bold text-slate-400">
                          ID: {concert.id}
                        </span>
                      </div>

                      <h3 className="mb-2 text-xl font-black leading-tight text-slate-800 transition-colors group-hover:text-[#7541A6]">
                        {concert.title ||
                          concert.event ||
                          "Event Tanpa Judul"}
                      </h3>

                      <div className="mb-5 flex flex-wrap items-center gap-2 text-sm font-medium text-slate-500">
                        <MapPin
                          size={16}
                          className="text-[#7541A6]"
                        />

                        <span>
                          {concert.location ||
                            concert.city ||
                            "Lokasi belum tersedia"}
                        </span>

                        <span className="mx-1">â€¢</span>

                        <CalendarDays
                          size={16}
                          className="text-[#7541A6]"
                        />

                        <span>
                          {formatDate(
                            concert.event_date ||
                            concert.date
                          )}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-600">
                            {sold} / {capacity} tiket terjual
                          </span>

                          <span className="text-[#7541A6]">
                            {percent}%
                          </span>
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#7541A6] transition-all duration-1000"
                            style={{
                              width: `${percent}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <Music2
                size={36}
                className="mx-auto mb-3 text-slate-300"
              />

              <h3 className="font-bold text-slate-700">
                Belum Ada Event
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Event yang kamu buat akan muncul di sini.
              </p>

              <Link
                href="/organizer/events/tambah"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#7541A6] px-5 py-3 text-sm font-bold text-white hover:bg-[#60358b]"
              >
                <PlusCircle size={17} />
                Tambah Event
              </Link>
            </div>
          )}
        </section>

        {/* PESANAN TERBARU */}

        <section className="mb-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-black text-slate-800">
              Pesanan Terbaru
            </h2>

            <Link
              href="/organizer/penjualan"
              className="inline-flex items-center gap-1 text-sm font-bold text-[#7541A6] hover:text-[#60358b]"
            >
              Lihat Semua Pesanan
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">
                      Kode Pesanan
                    </th>

                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">
                      Pembeli
                    </th>

                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">
                      Event
                    </th>

                    <th className="px-6 py-4 text-center text-xs font-bold uppercase tracking-wider">
                      Jml
                    </th>

                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {orders.slice(0, 5).map((order) => (
                    <tr
                      key={order.id || order.booking_code}
                      className="transition-colors hover:bg-slate-50/50"
                    >
                      <td className="px-6 py-4 font-mono text-xs font-bold text-slate-600">
                        {order.booking_code ||
                          `TXR-${order.id}`}
                      </td>

                      <td className="px-6 py-4 font-bold text-slate-800">
                        {order.customer_name ||
                          order.user_name ||
                          "Pembeli"}
                      </td>

                      <td className="px-6 py-4 font-medium text-slate-600">
                        {order.concert_title ||
                          order.event ||
                          "-"}
                      </td>

                      <td className="px-6 py-4 text-center font-bold text-slate-700">
                        {order.total_tickets ??
                          order.quantity ??
                          0}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold ${getStatusStyle(
                            order.status
                          )}`}
                        >
                          {getStatusLabel(order.status)}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {orders.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-12 text-center font-medium text-slate-400"
                      >
                        Belum ada pesanan masuk.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* EVENT TERDEKAT DAN AKTIVITAS */}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

          {/* EVENT TERDEKAT */}

          <section>
            <div className="mb-5">
              <h2 className="text-lg font-black text-slate-800">
                Event Terdekat
              </h2>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              {upcomingEvent ? (
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-purple-50 text-[#7541A6]">
                    <span className="text-xl font-black leading-none">
                      {new Date(
                        upcomingEvent.event_date ||
                        upcomingEvent.date
                      ).getDate()}
                    </span>

                    <span className="mt-1 text-[10px] font-bold uppercase">
                      {new Date(
                        upcomingEvent.event_date ||
                        upcomingEvent.date
                      ).toLocaleDateString("id-ID", {
                        month: "short",
                      })}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <h3 className="line-clamp-1 text-base font-black text-slate-800">
                      {upcomingEvent.title ||
                        upcomingEvent.event}
                    </h3>

                    <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-500">
                      <MapPin
                        size={14}
                        className="shrink-0 text-[#7541A6]"
                      />

                      {upcomingEvent.location ||
                        upcomingEvent.city ||
                        "Jakarta"}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {formatDate(
                        upcomingEvent.event_date ||
                        upcomingEvent.date
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-4 text-center">
                  <CalendarDays
                    size={32}
                    className="mx-auto mb-2 text-slate-300"
                  />

                  <p className="text-sm text-slate-500">
                    Belum ada event terdekat.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* AKTIVITAS TERBARU */}

          <section>
            <div className="mb-5">
              <h2 className="text-lg font-black text-slate-800">
                Aktivitas Terbaru
              </h2>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              {recentActivities.length > 0 ? (
                <div className="space-y-5">
                  {recentActivities.map((activity, index) => (
                    <div
                      key={`${activity.type}-${index}`}
                      className="flex gap-3"
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${activity.color}`}
                      >
                        <activity.icon size={16} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800">
                          {activity.title}
                        </p>

                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                          {activity.desc}
                        </p>

                        <p className="mt-1 text-[10px] text-slate-400">
                          {formatDate(activity.time)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-4 text-center text-sm text-slate-500">
                  Belum ada aktivitas.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

