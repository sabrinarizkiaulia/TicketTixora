
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { customerApi } from "@/lib/api";
import {
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  Calendar,
  Ticket,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

const LIMIT = 10;

/* ==========================================
   HELPERS
========================================== */

const formatRupiah = (value) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
};

const formatDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getOrderStatus = (status) => {
  const key = String(status || "").toUpperCase();

  switch (key) {
    case "PAID":
    case "SUCCESS":
    case "SETTLEMENT":
      return "PAID";

    case "PENDING":
      return "PENDING";

    case "CANCELLED":
      return "CANCELLED";

    case "EXPIRED":
      return "EXPIRED";

    case "REFUNDED":
      return "REFUNDED";

    default:
      return key || "UNKNOWN";
  }
};

/* ==========================================
   STATUS DISPLAY
========================================== */

const getStatusDisplay = (status) => {
  switch (getOrderStatus(status)) {
    case "PAID":
      return {
        label: "LUNAS",
        className:
          "bg-emerald-500/10 text-emerald-400 ring-emerald-500/30",
        icon: CheckCircle2,
      };

    case "PENDING":
      return {
        label: "MENUNGGU",
        className:
          "bg-amber-500/10 text-amber-400 ring-amber-500/30",
        icon: Clock,
      };

    case "CANCELLED":
      return {
        label: "DIBATALKAN",
        className:
          "bg-red-500/10 text-red-400 ring-red-500/30",
        icon: XCircle,
      };

    case "EXPIRED":
      return {
        label: "EXPIRED",
        className:
          "bg-slate-500/10 text-slate-400 ring-slate-500/30",
        icon: Clock,
      };

    case "REFUNDED":
      return {
        label: "REFUND",
        className:
          "bg-purple-500/10 text-purple-400 ring-purple-500/30",
        icon: RefreshCw,
      };

    default:
      return {
        label: status || "UNKNOWN",
        className:
          "bg-slate-500/10 text-slate-400 ring-slate-500/30",
        icon: AlertCircle,
      };
  }
};

/* ==========================================
   PAGE
========================================== */

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("ALL");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  /* ==========================================
     FETCH ORDERS
  ========================================== */

  const fetchOrders = useCallback(async () => {
    try {
      setError("");

      const response = await customerApi.getOrders();

      let result = response;

      if (response?.data?.data !== undefined) {
        result = response.data;
      } else if (
        response?.data !== undefined &&
        !Array.isArray(response.data)
      ) {
        result = response;
      } else if (Array.isArray(response?.data)) {
        result = {
          success: true,
          data: response.data,
        };
      }

      const orderList = Array.isArray(result)
        ? result
        : Array.isArray(result?.data)
          ? result.data
          : Array.isArray(result?.orders)
            ? result.orders
            : [];

      if (!Array.isArray(result) && result?.success === false) {
        throw new Error(
          result.message || "Gagal mengambil data pesanan."
        );
      }

      setOrders(orderList);
    } catch (err) {
      console.error(
        "Gagal mengambil riwayat pesanan:",
        err
      );

      setOrders([]);
      setError(
        err?.message ||
          "Terjadi kesalahan saat mengambil riwayat pesanan."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchOrders();
  }, [fetchOrders, refreshKey]);

  /* ==========================================
     REFRESH
  ========================================== */

  const handleRefresh = () => {
    setRefreshing(true);
    setRefreshKey((current) => current + 1);
  };

  /* ==========================================
     FILTER DATA
  ========================================== */

  const filteredOrders = useMemo(() => {
    let result = [...orders];

    if (activeTab !== "ALL") {
      result = result.filter(
        (order) =>
          getOrderStatus(order.status) === activeTab
      );
    }

    const keyword = searchTerm.trim().toLowerCase();

    if (keyword) {
      result = result.filter((order) => {
        const searchableText = [
          order.booking_code,
          order.concert_title,
          order.artist,
          order.ticket_category,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchableText.includes(keyword);
      });
    }

    result.sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime();
      const dateB = new Date(b.created_at || 0).getTime();

      return dateB - dateA;
    });

    return result;
  }, [orders, activeTab, searchTerm]);

  /* ==========================================
     SUMMARY COUNTS
  ========================================== */

  const counts = useMemo(() => {
    return orders.reduce(
      (acc, order) => {
        const status = getOrderStatus(order.status);

        acc.ALL += 1;

        if (status === "PAID") acc.PAID += 1;
        if (status === "PENDING") acc.PENDING += 1;
        if (status === "CANCELLED") acc.CANCELLED += 1;
        if (status === "EXPIRED") acc.EXPIRED += 1;
        if (status === "REFUNDED") acc.REFUNDED += 1;

        return acc;
      },
      {
        ALL: 0,
        PAID: 0,
        PENDING: 0,
        CANCELLED: 0,
        EXPIRED: 0,
        REFUNDED: 0,
      }
    );
  }, [orders]);

  /* ==========================================
     SUMMARY CARDS
  ========================================== */

  const summaryCards = [
    {
      label: "Total Pesanan",
      value: counts.ALL,
      filter: "ALL",
      color: "text-white",
      icon: Ticket,
      iconColor: "text-[#d8b4fe]",
    },
    {
      label: "Pesanan Lunas",
      value: counts.PAID,
      filter: "PAID",
      color: "text-emerald-400",
      icon: CheckCircle2,
      iconColor: "text-emerald-400",
    },
    {
      label: "Menunggu",
      value: counts.PENDING,
      filter: "PENDING",
      color: "text-amber-400",
      icon: Clock,
      iconColor: "text-amber-400",
    },
    {
      label: "Dibatalkan",
      value: counts.CANCELLED,
      filter: "CANCELLED",
      color: "text-rose-400",
      icon: XCircle,
      iconColor: "text-rose-400",
    },
  ];

  /* ==========================================
     PAGINATION
  ========================================== */

  const totalOrders = filteredOrders.length;
  const totalPages = Math.ceil(totalOrders / LIMIT);
  const currentPage = Math.min(page, Math.max(totalPages, 1));

  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * LIMIT;

    return filteredOrders.slice(
      startIndex,
      startIndex + LIMIT
    );
  }, [filteredOrders, currentPage]);

  /* ==========================================
     HANDLERS
  ========================================== */

  const handleTabChange = (value) => {
    setActiveTab(value);
    setPage(1);
  };

  const handleSummaryClick = (value) => {
    setActiveTab((current) =>
      current === value && value !== "ALL"
        ? "ALL"
        : value
    );
    setPage(1);
  };

  const handleSearchChange = (value) => {
    setSearchTerm(value);
    setPage(1);
  };

  /* ==========================================
     RENDER
  ========================================== */

  return (
    <main className="min-h-screen w-full bg-transparent px-4 py-8 font-sans sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white">
              Riwayat Pesanan
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              Pantau seluruh transaksi pembelian tiket konser kamu.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/30 bg-[#1e162b] px-4 py-2.5 text-sm font-semibold text-[#d8b4fe] shadow-sm transition hover:border-purple-500/60 hover:bg-[#2a1f3d] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={
                refreshing ? "animate-spin" : ""
              }
            />

            {refreshing ? "Memuat..." : "Refresh Data"}
          </button>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            const isActive = activeTab === card.filter;

            return (
              <button
                key={card.filter}
                type="button"
                onClick={() =>
                  handleSummaryClick(card.filter)
                }
                aria-pressed={isActive}
                className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 sm:p-5 ${
                  isActive
                    ? "scale-[1.03] border-purple-400 bg-[#38264f] shadow-xl shadow-purple-950/40 ring-1 ring-purple-400/40"
                    : "border-purple-500/20 bg-[#1e162b] hover:-translate-y-1 hover:border-purple-400/50 hover:bg-[#2a1f3d] hover:shadow-lg hover:shadow-purple-950/20"
                }`}
              >
                {/* ACTIVE INDICATOR */}
                {isActive && (
                  <span className="absolute right-3 top-3 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-purple-300 opacity-50" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-purple-300" />
                  </span>
                )}

                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-400 sm:text-sm">
                    {card.label}
                  </p>

                  <Icon
                    size={20}
                    className={`${card.iconColor} shrink-0 transition-transform duration-300 ${
                      isActive
                        ? "scale-110"
                        : "group-hover:scale-110"
                    }`}
                  />
                </div>

                <p
                  className={`mt-3 text-2xl font-black transition-all duration-300 sm:text-3xl ${card.color} ${
                    isActive ? "translate-x-1" : ""
                  }`}
                >
                  {card.value}
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <span
                    className={`text-[11px] font-semibold transition-colors ${
                      isActive
                        ? "text-purple-200"
                        : "text-slate-500 group-hover:text-purple-300"
                    }`}
                  >
                    {isActive
                      ? "Sedang dipilih"
                      : "Lihat pesanan"}
                  </span>

                  <span
                    className={`text-xs transition-all duration-300 ${
                      isActive
                        ? "translate-x-0 opacity-100 text-purple-200"
                        : "-translate-x-1 opacity-0"
                    }`}
                  >
                    ✓
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* TABLE CONTAINER */}
        <div className="overflow-hidden rounded-2xl border border-purple-500/20 bg-[#1e162b] shadow-xl">

          {/* TABLE HEADER */}
          <div className="flex flex-col items-center justify-between gap-4 border-b border-purple-500/10 p-5 md:flex-row">
            <div className="flex items-center gap-2 text-lg font-bold text-white">
              <Ticket
                size={20}
                className="text-[#d8b4fe]"
              />
              {activeTab === "ALL"
                ? "Semua Pesanan"
                : activeTab === "PAID"
                  ? "Pesanan Lunas"
                  : activeTab === "PENDING"
                    ? "Pesanan Menunggu"
                    : activeTab === "CANCELLED"
                      ? "Pesanan Dibatalkan"
                      : "Riwayat Pesanan"}
            </div>

            <div className="relative w-full md:w-80">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                size={18}
              />

              <input
                type="text"
                placeholder="Cari konser atau kode booking..."
                value={searchTerm}
                onChange={(e) =>
                  handleSearchChange(e.target.value)
                }
                className="w-full rounded-xl border border-purple-500/20 bg-[#130e1c] py-2.5 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50"
              />
            </div>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-purple-500/20 bg-[#2a1f3d] text-slate-400">
                <tr>
                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    Waktu Pesan
                  </th>

                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    Kode Booking
                  </th>

                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    Event
                  </th>

                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    Kategori Tiket
                  </th>

                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    Jumlah
                  </th>

                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    Total Pembayaran
                  </th>

                  <th className="whitespace-nowrap px-5 py-4 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-purple-500/10">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-14 text-center text-slate-400"
                    >
                      <Loader2
                        className="mx-auto mb-2 animate-spin text-[#d8b4fe]"
                        size={26}
                      />
                      Memuat riwayat pesanan...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-14 text-center"
                    >
                      <AlertCircle
                        size={30}
                        className="mx-auto mb-2 text-rose-400"
                      />

                      <p className="font-semibold text-rose-300">
                        Gagal memuat riwayat pesanan
                      </p>

                      <p className="mt-1 text-sm text-slate-400">
                        {error}
                      </p>

                      <button
                        type="button"
                        onClick={handleRefresh}
                        className="mt-4 rounded-lg bg-[#6d3b9b] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#8e5ad6]"
                      >
                        Coba Lagi
                      </button>
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-16 text-center"
                    >
                      <Ticket
                        size={32}
                        className="mx-auto mb-3 text-[#d8b4fe]"
                      />

                      <p className="font-semibold text-white">
                        Belum Ada Riwayat Pesanan
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Pesanan tiket konser kamu akan muncul di sini.
                      </p>

                      <Link
                        href="/"
                        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#6d3b9b] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#8e5ad6]"
                      >
                        Cari Konser
                        <ChevronRight size={15} />
                      </Link>
                    </td>
                  </tr>
                ) : paginatedOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-14 text-center"
                    >
                      <Search
                        size={28}
                        className="mx-auto mb-2 text-[#d8b4fe]"
                      />

                      <p className="font-semibold text-white">
                        Pesanan Tidak Ditemukan
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Coba ubah kata kunci atau pilihan filter.
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          setSearchTerm("");
                          setActiveTab("ALL");
                          setPage(1);
                        }}
                        className="mt-3 text-xs font-bold text-[#d8b4fe] hover:underline"
                      >
                        Reset Pencarian
                      </button>
                    </td>
                  </tr>
                ) : (
                  paginatedOrders.map((order) => {
                    const status = getStatusDisplay(
                      order.status
                    );
                    const StatusIcon = status.icon;

                    const quantity =
                      order.total_tickets ??
                      order.quantity ??
                      1;

                    return (
                      <tr
                        key={order.id}
                        className="transition-colors hover:bg-[#2a1f3d]/50"
                      >
                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                          <div className="flex items-center gap-2">
                            <Calendar
                              size={14}
                              className="shrink-0 text-[#d8b4fe]"
                            />
                            {formatDate(order.created_at)}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-bold text-white">
                          {order.booking_code ||
                            `#${order.id || "-"}`}
                        </td>

                        <td className="max-w-[220px] px-5 py-4">
                          <p className="truncate font-semibold text-slate-200">
                            {order.concert_title || "Konser"}
                          </p>

                          {order.artist && (
                            <p className="mt-1 truncate text-xs text-slate-400">
                              {order.artist}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                          {order.ticket_category || "-"}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                          {Number(quantity)} tiket
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-bold text-white">
                          {formatRupiah(order.total_amount)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-bold ring-1 ring-inset ${status.className}`}
                          >
                            <StatusIcon size={12} />
                            {status.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          {!loading && !error && totalOrders > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-purple-500/10 px-5 py-4 sm:flex-row">
              <p className="text-xs text-slate-400">
                Menampilkan{" "}
                <span className="font-semibold text-slate-200">
                  {(currentPage - 1) * LIMIT + 1}
                </span>
                {" - "}
                <span className="font-semibold text-slate-200">
                  {Math.min(
                    currentPage * LIMIT,
                    totalOrders
                  )}
                </span>
                {" dari "}
                <span className="font-semibold text-slate-200">
                  {totalOrders}
                </span>{" "}
                pesanan
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() =>
                    setPage((current) =>
                      Math.max(1, current - 1)
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-purple-500/20 bg-[#2a1f3d] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-[#342648] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                  Sebelumnya
                </button>

                <span className="px-2 text-xs font-semibold text-[#d8b4fe]">
                  {currentPage} / {Math.max(totalPages, 1)}
                </span>

                <button
                  type="button"
                  disabled={
                    currentPage >= totalPages ||
                    totalPages === 0
                  }
                  onClick={() =>
                    setPage((current) =>
                      Math.min(totalPages, current + 1)
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-purple-500/20 bg-[#2a1f3d] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-[#342648] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Berikutnya
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
