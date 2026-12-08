"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  CalendarDays,
  ReceiptText,
  LoaderCircle,
} from "lucide-react";
import { eoApi } from "@/lib/api";

// =====================================================
// KONSTANTA
// =====================================================

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const PAGE_SIZE = 100;

// =====================================================
// HELPER
// =====================================================

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getOrderDate(order) {
  return order.paid_at || order.created_at || null;
}

/**
 * apiRequest pada project ini mengembalikan JSON body secara langsung.
 * Normalisasi ini juga tetap mendukung response Axios jika digunakan.
 */
function normalizeResponse(response) {
  // Jika response berasal dari Axios, ambil JSON body.
  // Jika apiRequest mengembalikan JSON langsung, gunakan response itu sendiri.
  const payload = Array.isArray(response?.data)
    ? response
    : response?.data ?? response;

  return {
    success: payload?.success,
    rows: Array.isArray(payload?.data) ? payload.data : [],
    pagination: payload?.pagination || null,
    message: payload?.message || "",
  };
}
// =====================================================
// KOMPONEN GRAFIK PENJUALAN
// =====================================================

function SalesChart({ data, year }) {
  const width = 900;
  const height = 260;

  const left = 42;
  const right = 858;
  const top = 22;
  const bottom = 190;

  const maxValue = Math.max(...data, 0);
  const chartMax = maxValue > 0 ? maxValue * 1.15 : 100;

  const points = data.map((value, index) => {
    const x = left + (index * (right - left)) / 11;

    const y =
      bottom - (value / chartMax) * (bottom - top);

    return {
      x,
      y,
      value,
    };
  });

  const linePath = points
    .map((point, index) => {
      return `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`;
    })
    .join(" ");

  const areaPath = [
    `M ${points[0].x} ${bottom}`,
    ...points.map((point) => `L ${point.x} ${point.y}`),
    `L ${points[points.length - 1].x} ${bottom}`,
    "Z",
  ].join(" ");

  const gridLines = [0, 1, 2, 3];

  return (
    <div className="w-full">
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Grafik pendapatan bulanan tahun ${year}`}
        >
          <defs>
            <linearGradient
              id="salesAreaGradient"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="#7C3AED"
                stopOpacity="0.28"
              />

              <stop
                offset="100%"
                stopColor="#7C3AED"
                stopOpacity="0.015"
              />
            </linearGradient>
          </defs>

          {gridLines.map((line) => {
            const y =
              top + (line * (bottom - top)) / 3;

            return (
              <line
                key={line}
                x1={left}
                y1={y}
                x2={right}
                y2={y}
                stroke="#E5E7EB"
                strokeWidth="1"
                strokeDasharray="5 6"
              />
            );
          })}

          <path
            d={areaPath}
            fill="url(#salesAreaGradient)"
          />

          <path
            d={linePath}
            fill="none"
            stroke="#7C3AED"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((point, index) => (
            <circle
              key={index}
              cx={point.x}
              cy={point.y}
              r="4.5"
              fill="white"
              stroke="#7C3AED"
              strokeWidth="2.5"
            >
              <title>
                {MONTHS[index]}: {formatRupiah(point.value)}
              </title>
            </circle>
          ))}

          {MONTHS.map((month, index) => {
            const x =
              left + (index * (right - left)) / 11;

            return (
              <text
                key={month}
                x={x}
                y="225"
                textAnchor="middle"
                fontSize="12"
                fill="#64748B"
              >
                {month}
              </text>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
        <span className="h-2.5 w-2.5 rounded-full bg-purple-600" />
        Pendapatan dari transaksi berhasil dibayar
      </div>
    </div>
  );
}

// =====================================================
// KARTU STATISTIK
// =====================================================

function StatisticCard({
  icon: Icon,
  label,
  value,
  iconClass,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-4">
        <div
          className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-xl p-3 ${iconClass}`}
        >
          <Icon size={25} />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500">
            {label}
          </p>

          <p className="mt-1 break-words text-xl font-bold text-gray-900">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

// =====================================================
// HALAMAN LAPORAN TIKET TERJUAL
// =====================================================

export default function TiketTerjualPage() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const currentYear = new Date().getFullYear();

  // ===================================================
  // AMBIL SEMUA DATA PESANAN DARI BACKEND
  // ===================================================

  const fetchOrders = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      let allOrders = [];
      let currentPage = 1;
      let totalPages = 1;

      do {
        const response = await eoApi.getOrders({
          page: currentPage,
          limit: PAGE_SIZE,
        });

        const result = normalizeResponse(response);

        if (result.success === false) {
          throw new Error(
            result.message || "Backend gagal mengambil data pesanan"
          );
        }

        allOrders = allOrders.concat(result.rows);

        // Backend getEOOrders mengirim pagination.totalPages.
        totalPages = Number(
          result.pagination?.totalPages || 1
        );

        currentPage += 1;

        // Pengaman jika response backend tidak sesuai.
        if (!result.pagination) {
          break;
        }
      } while (currentPage <= totalPages);

      setOrders(allOrders);
    } catch (err) {
      console.error("Fetch tiket terjual error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Gagal mengambil data laporan tiket terjual"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // ===================================================
  // FILTER PESANAN YANG SUDAH DIBAYAR
  // ===================================================

  const paidOrders = useMemo(() => {
    return orders.filter(
      (order) =>
        String(order.status || "").toUpperCase() === "PAID"
    );
  }, [orders]);

  // ===================================================
  // HITUNG STATISTIK PENJUALAN
  // ===================================================

  const statistics = useMemo(() => {
    const totalRevenue = paidOrders.reduce(
      (total, order) => {
        return total + Number(order.total_amount || 0);
      },
      0
    );

    const totalTickets = paidOrders.reduce(
      (total, order) => {
        return total + Number(order.total_tickets || 0);
      },
      0
    );

    const uniqueBuyers = new Set(
      paidOrders
        .map((order) => {
          return (
            order.user_id ||
            order.customer_email ||
            null
          );
        })
        .filter(Boolean)
    );

    return {
      totalRevenue,
      totalTickets,
      totalBuyers: uniqueBuyers.size,
      totalOrders: paidOrders.length,
    };
  }, [paidOrders]);

  // ===================================================
  // HITUNG PENDAPATAN PER BULAN
  // ===================================================

  const monthlyRevenue = useMemo(() => {
    const monthly = Array(12).fill(0);

    paidOrders.forEach((order) => {
      const dateValue = getOrderDate(order);

      if (!dateValue) return;

      const date = new Date(dateValue);

      if (Number.isNaN(date.getTime())) return;

      if (date.getFullYear() !== currentYear) return;

      monthly[date.getMonth()] += Number(
        order.total_amount || 0
      );
    });

    return monthly;
  }, [paidOrders, currentYear]);

  const currentYearRevenue = useMemo(() => {
    return monthlyRevenue.reduce(
      (total, value) => total + value,
      0
    );
  }, [monthlyRevenue]);

  // ===================================================
  // PENCARIAN DAN PENGURUTAN PESANAN
  // ===================================================

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const sortedOrders = [...paidOrders].sort(
      (a, b) => {
        const dateA = new Date(
          getOrderDate(a) || 0
        ).getTime();

        const dateB = new Date(
          getOrderDate(b) || 0
        ).getTime();

        return dateB - dateA;
      }
    );

    if (!keyword) return sortedOrders;

    return sortedOrders.filter((order) => {
      const searchable = [
        order.booking_code,
        order.customer_name,
        order.customer_email,
        order.concert_title,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(keyword);
    });
  }, [paidOrders, search]);

  // ===================================================
  // TAMPILAN LOADING
  // ===================================================

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle className="h-9 w-9 animate-spin text-purple-600" />

          <p className="text-sm text-gray-500">
            Memuat laporan penjualan tiket...
          </p>
        </div>
      </div>
    );
  }

  // ===================================================
  // TAMPILAN UTAMA
  // ===================================================

  return (
    <div className="min-h-screen bg-[#F7F8FC] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* HEADER */}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/organizer/tiket"
              className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-purple-700"
            >
              <ArrowLeft size={17} />
              Kembali ke Menu Tiket
            </Link>

            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Laporan Tiket Terjual
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Pantau transaksi yang sudah dibayar dan tren penjualan tiket.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchOrders(true)}
            disabled={refreshing}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-purple-300 hover:text-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />

            {refreshing ? "Memuat..." : "Refresh Data"}
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle
              size={19}
              className="mt-0.5 shrink-0"
            />

            <div>
              <p className="font-semibold">
                Gagal memuat laporan
              </p>

              <p className="mt-1">{error}</p>

              <button
                type="button"
                onClick={() => fetchOrders()}
                className="mt-2 font-semibold underline"
              >
                Coba lagi
              </button>
            </div>
          </div>
        )}

        {/* STATISTIK */}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatisticCard
            icon={Wallet}
            label="Total Pendapatan"
            value={formatRupiah(statistics.totalRevenue)}
            iconClass="bg-emerald-50 text-emerald-600"
          />

          <StatisticCard
            icon={Ticket}
            label="Tiket Terjual"
            value={statistics.totalTickets.toLocaleString("id-ID")}
            iconClass="bg-purple-50 text-purple-600"
          />

          <StatisticCard
            icon={Users}
            label="Total Pembeli"
            value={statistics.totalBuyers.toLocaleString("id-ID")}
            iconClass="bg-blue-50 text-blue-600"
          />
        </div>

        {/* GRAFIK PENJUALAN */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp
                  size={21}
                  className="text-purple-600"
                />

                <h2 className="text-lg font-bold text-gray-900">
                  Tren Penjualan Tahunan ({currentYear})
                </h2>
              </div>

              <p className="mt-1 text-sm text-gray-500">
                Grafik pendapatan dari transaksi yang sudah dibayar.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-700">
              <CalendarDays size={15} />
              Tahun {currentYear}
            </div>
          </div>

          <SalesChart
            data={monthlyRevenue}
            year={currentYear}
          />

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-gray-100 pt-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-gray-500">
                Total Transaksi Berhasil
              </p>

              <p className="mt-1 text-lg font-bold text-gray-900">
                {statistics.totalOrders.toLocaleString("id-ID")}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">
                Pendapatan Tahun Ini
              </p>

              <p className="mt-1 text-lg font-bold text-gray-900">
                {formatRupiah(currentYearRevenue)}
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs text-gray-500">
                Status Perhitungan
              </p>

              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
                <CheckCircle2 size={16} />
                Hanya PAID
              </p>
            </div>
          </div>
        </section>

        {/* RIWAYAT TRANSAKSI */}

        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <div className="flex items-center gap-2">
                <ReceiptText
                  size={20}
                  className="text-purple-600"
                />

                <h2 className="text-lg font-bold text-gray-900">
                  Riwayat Tiket Terjual
                </h2>
              </div>

              <p className="mt-1 text-sm text-gray-500">
                Daftar pesanan yang telah berhasil dibayar.
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari kode, pembeli, konser..."
                className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 px-5 py-3 text-xs text-gray-500 sm:px-6">
            <span>
              Menampilkan {filteredOrders.length} transaksi berhasil
            </span>

            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
              <CheckCircle2 size={14} />
              Status PAID
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-white">
                <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-6 py-4 font-semibold">
                    Kode Pesanan
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Pembeli
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Konser
                  </th>

                  <th className="px-6 py-4 text-center font-semibold">
                    Jumlah Tiket
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Total Pembayaran
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Tanggal Dibayar
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredOrders.length > 0 ? (
                  filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="text-sm font-semibold text-gray-900">
                          {order.booking_code || `#${order.id}`}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold text-gray-900">
                          {order.customer_name || "-"}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {order.customer_email || "-"}
                        </p>
                      </td>

                      <td className="max-w-[200px] px-6 py-4">
                        <p className="truncate text-sm font-medium text-gray-800">
                          {order.concert_title || "-"}
                        </p>
                      </td>

                      <td className="px-6 py-4 text-center">
                        <span className="text-sm font-semibold text-gray-900">
                          {Number(order.total_tickets || 0).toLocaleString("id-ID")}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="text-sm font-bold text-gray-900">
                          {formatRupiah(order.total_amount)}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">
                        {formatDate(getOrderDate(order))}
                      </td>

                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={13} />
                          Lunas
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-14 text-center"
                    >
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                          <Ticket size={23} />
                        </div>

                        <p className="font-semibold text-gray-800">
                          {search
                            ? "Pesanan tidak ditemukan"
                            : "Belum ada tiket terjual"}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                          {search
                            ? "Coba gunakan kata kunci pencarian lain."
                            : "Transaksi akan muncul di sini setelah pembayaran berhasil."}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-gray-100 px-5 py-4 text-xs text-gray-500 sm:px-6">
            Data laporan diambil dari pesanan EO yang sedang login.
            Hanya transaksi berstatus PAID yang dihitung sebagai penjualan.
          </div>
        </section>
      </div>
    </div>
  );
}