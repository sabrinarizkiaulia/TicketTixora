
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Eye,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  Calendar,
  User,
  Ticket,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { eoApi } from "@/lib/api";

const LIMIT = 10;

const STATUS_TABS = [
  { label: "Semua", value: "" },
  { label: "Pending", value: "PENDING" },
  { label: "Lunas", value: "PAID" },
  { label: "Dibatalkan", value: "CANCELLED" },
  { label: "Expired", value: "EXPIRED" },
  { label: "Refund", value: "REFUNDED" },
];

export default function SemuaPesananPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("Semua");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: LIMIT,
    totalPages: 0,
  });

  const [refreshKey, setRefreshKey] = useState(0);

  const fetchOrders = useCallback(async () => {
    try {
      setError("");

      const selectedStatus = STATUS_TABS.find(
        (tab) => tab.label === activeTab
      )?.value;

      const params = {
        page,
        limit: LIMIT,
      };

      if (selectedStatus) {
        params.status = selectedStatus;
      }

      if (searchTerm.trim()) {
        params.search = searchTerm.trim();
      }

      const response = await eoApi.getOrders(params);

      // Mendukung response JSON langsung maupun response terbungkus.
      const result =
        response?.data?.data !== undefined
          ? response.data
          : response?.data !== undefined
            ? response
            : response;

      if (!result?.success) {
        throw new Error(
          result?.message || "Gagal mengambil data pesanan."
        );
      }

      const orderList = Array.isArray(result.data)
        ? result.data
        : [];

      setOrders(orderList);

      setPagination(
        result.pagination || {
          total: orderList.length,
          page,
          limit: LIMIT,
          totalPages: orderList.length > 0 ? 1 : 0,
        }
      );
    } catch (err) {
      console.error("Gagal mengambil pesanan EO:", err);

      setOrders([]);
      setPagination({
        total: 0,
        page: 1,
        limit: LIMIT,
        totalPages: 0,
      });

      setError(
        err?.message ||
          "Terjadi kesalahan saat mengambil data pesanan."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab, page, searchTerm, refreshKey]);

  useEffect(() => {
    setLoading(true);

    const timer = setTimeout(() => {
      fetchOrders();
    }, searchTerm.trim() ? 400 : 0);

    return () => clearTimeout(timer);
  }, [fetchOrders, searchTerm]);

  const handleRefresh = () => {
    setRefreshing(true);
    setRefreshKey((current) => current + 1);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleSearchChange = (value) => {
    setSearchTerm(value);
    setPage(1);
  };

  const formatRupiah = (value) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(value) || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusDisplay = (status) => {
    switch (String(status || "").toUpperCase()) {
      case "PAID":
        return {
          label: "LUNAS",
          className:
            "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
          icon: CheckCircle2,
        };

      case "PENDING":
        return {
          label: "PENDING",
          className:
            "bg-amber-50 text-amber-700 ring-amber-600/20",
          icon: Clock,
        };

      case "CANCELLED":
        return {
          label: "DIBATALKAN",
          className:
            "bg-red-50 text-red-700 ring-red-600/20",
          icon: XCircle,
        };

      case "EXPIRED":
        return {
          label: "EXPIRED",
          className:
            "bg-slate-100 text-slate-600 ring-slate-500/20",
          icon: Clock,
        };

      case "REFUNDED":
        return {
          label: "REFUND",
          className:
            "bg-purple-50 text-purple-700 ring-purple-600/20",
          icon: RefreshCw,
        };

      default:
        return {
          label: status || "UNKNOWN",
          className:
            "bg-slate-100 text-slate-600 ring-slate-500/20",
          icon: AlertCircle,
        };
    }
  };

  const totalPages = Number(pagination.totalPages || 0);
  const totalOrders = Number(pagination.total || 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6 pt-2 pb-12">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Daftar Pesanan
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau semua transaksi pembelian tiket untuk event Anda.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-colors disabled:opacity-50"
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

      {/* KARTU TABEL */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* HEADER TABEL */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row gap-4 justify-between items-center bg-white">
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Ticket
              size={20}
              className="text-[#C4A46C]"
            />
            Semua Pesanan
            <span className="ml-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              {totalOrders}
            </span>
          </div>

          <div className="relative w-full md:w-80">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={18}
            />

            <input
              type="text"
              placeholder="Cari nama pembeli, event, atau kode..."
              value={searchTerm}
              onChange={(e) =>
                handleSearchChange(e.target.value)
              }
              className="w-full rounded-xl border border-slate-300 py-2 pl-10 pr-4 text-sm outline-none focus:border-[#C4A46C] focus:ring-1 focus:ring-[#C4A46C] transition-all bg-slate-50/50"
            />
          </div>
        </div>

        {/* FILTER STATUS */}
        <div className="px-5 py-3 border-b border-slate-100 flex gap-2 bg-white overflow-x-auto">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => handleTabChange(tab.label)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                activeTab === tab.label
                  ? "bg-[#1A0F21] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TABEL DATA */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">
                  Waktu Pesan
                </th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">
                  Kode Booking
                </th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">
                  Pembeli
                </th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">
                  Event
                </th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">
                  Jumlah Tiket
                </th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">
                  Total
                </th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">
                  Status
                </th>
                <th className="px-6 py-4 font-semibold text-right whitespace-nowrap">
                  Aksi
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-6 py-12 text-center text-slate-500"
                  >
                    <Loader2
                      className="animate-spin mx-auto text-[#C4A46C] mb-2"
                      size={24}
                    />
                    Memuat data pesanan...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-6 py-12 text-center"
                  >
                    <AlertCircle
                      size={28}
                      className="mx-auto mb-2 text-red-500"
                    />
                    <p className="font-semibold text-red-600">
                      Gagal memuat pesanan
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {error}
                    </p>
                    <button
                      type="button"
                      onClick={handleRefresh}
                      className="mt-4 rounded-lg bg-[#1A0F21] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                    >
                      Coba Lagi
                    </button>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-6 py-12 text-center text-slate-500"
                  >
                    <Ticket
                      size={28}
                      className="mx-auto mb-2 text-slate-300"
                    />
                    <p className="font-medium">
                      Tidak ada pesanan ditemukan.
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Pesanan akan muncul di sini setelah tersedia.
                    </p>
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const status = getStatusDisplay(order.status);
                  const StatusIcon = status.icon;

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Calendar
                            size={14}
                            className="text-slate-400"
                          />
                          {formatDate(order.created_at)}
                        </div>
                      </td>

                      <td className="px-6 py-4 font-bold text-slate-800 whitespace-nowrap">
                        {order.booking_code || "-"}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-slate-700">
                          <User
                            size={14}
                            className="text-slate-400"
                          />
                          {order.customer_name || "-"}
                        </div>
                        {order.customer_email && (
                          <p className="mt-1 pl-5 text-xs text-slate-400">
                            {order.customer_email}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4 text-slate-600 font-medium whitespace-nowrap">
                        {order.concert_title || "-"}
                      </td>

                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                        {Number(order.total_tickets || 0)} tiket
                      </td>

                      <td className="px-6 py-4 font-bold text-slate-800 whitespace-nowrap">
                        {formatRupiah(order.total_amount)}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${status.className}`}
                        >
                          <StatusIcon size={12} />
                          {status.label}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <Link
                          href={`/organizer/penjualan/pembayaran/${order.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#C4A46C] transition-colors"
                        >
                          <Eye size={14} />
                          Detail
                        </Link>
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
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
            <p className="text-xs text-slate-500">
              Menampilkan{" "}
              <span className="font-semibold text-slate-700">
                {(page - 1) * LIMIT + 1}
              </span>
              {" - "}
              <span className="font-semibold text-slate-700">
                {Math.min(page * LIMIT, totalOrders)}
              </span>
              {" dari "}
              <span className="font-semibold text-slate-700">
                {totalOrders}
              </span>{" "}
              pesanan
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() =>
                  setPage((current) => Math.max(1, current - 1))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={15} />
                Sebelumnya
              </button>

              <span className="px-2 text-xs font-semibold text-slate-600">
                {page} / {Math.max(totalPages, 1)}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() =>
                  setPage((current) =>
                    Math.min(totalPages, current + 1)
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Berikutnya
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
