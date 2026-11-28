"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  LoaderCircle,
  Search,
  X,
  ChevronRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  XCircle,
  SlidersHorizontal,
  Wallet,
} from "lucide-react";
import { customerApi } from "@/lib/api";
function rupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function dateFormat(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/* =========================================================
   DETEKSI METODE PEMBAYARAN
   ========================================================= */
function detectPaymentMethod(order) {
  const p = order.payment || {};
  
  const rawString = [
    p.payment_type,
    p.bank,
    p.payment_method,
    p.channel,
    p.issuer,
    p.store,
    p.acquirer,
    p.va_numbers?.[0]?.bank,
    p.va_numbers?.[0]?.va_number,
    p.permata_va_number,
    p.bill_key,
    p.biller_code,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const has = (...keywords) => keywords.some((k) => rawString.includes(k));

  if (has("bca")) {
    return {
      label: "BCA",
      full: "Bank Central Asia",
      short: "BCA",
      bg: "bg-blue-50/80",
      text: "text-blue-700",
      border: "border-blue-200",
      chip: "bg-blue-600",
    };
  }
  if (has("bri")) {
    return {
      label: "BRI",
      full: "Bank Rakyat Indonesia",
      short: "BRI",
      bg: "bg-sky-50/80",
      text: "text-sky-700",
      border: "border-sky-200",
      chip: "bg-sky-600",
    };
  }
  if (has("bni")) {
    return {
      label: "BNI",
      full: "Bank Negara Indonesia",
      short: "BNI",
      bg: "bg-orange-50/80",
      text: "text-orange-700",
      border: "border-orange-200",
      chip: "bg-orange-600",
    };
  }
  if (has("mandiri")) {
    return {
      label: "Mandiri",
      full: "Bank Mandiri",
      short: "MDR",
      bg: "bg-amber-50/80",
      text: "text-amber-700",
      border: "border-amber-200",
      chip: "bg-amber-600",
    };
  }
  if (has("permata")) {
    return {
      label: "Permata",
      full: "Bank Permata",
      short: "PRM",
      bg: "bg-emerald-50/80",
      text: "text-emerald-700",
      border: "border-emerald-200",
      chip: "bg-emerald-600",
    };
  }
  if (has("gopay")) {
    return {
      label: "GoPay",
      full: "GoPay",
      short: "GO",
      bg: "bg-green-50/80",
      text: "text-green-700",
      border: "border-green-200",
      chip: "bg-green-600",
    };
  }
  if (has("ovo")) {
    return {
      label: "OVO",
      full: "OVO",
      short: "OVO",
      bg: "bg-purple-50/80",
      text: "text-purple-700",
      border: "border-purple-200",
      chip: "bg-purple-600",
    };
  }
  if (has("dana")) {
    return {
      label: "DANA",
      full: "DANA",
      short: "DANA",
      bg: "bg-blue-50/80",
      text: "text-blue-700",
      border: "border-blue-200",
      chip: "bg-blue-500",
    };
  }
  if (has("qris", "qr")) {
    return {
      label: "QRIS",
      full: "QRIS (Semua Bank)",
      short: "QR",
      bg: "bg-slate-100",
      text: "text-slate-700",
      border: "border-slate-300",
      chip: "bg-slate-700",
    };
  }
  if (has("va", "virtual")) {
    return {
      label: "Virtual Account",
      full: "Virtual Account",
      short: "VA",
      bg: "bg-indigo-50/80",
      text: "text-indigo-700",
      border: "border-indigo-200",
      chip: "bg-indigo-600",
    };
  }

  if (String(order.status || "").toUpperCase() === "PENDING") {
    return {
      label: "Belum Memilih",
      full: "Menunggu",
      short: "?",
      bg: "bg-slate-50",
      text: "text-slate-500",
      border: "border-slate-200 border-dashed",
      chip: "bg-slate-400",
    };
  }

  return {
    label: "Metode Lain",
    full: "Transfer / Retail",
    short: "PAY",
    bg: "bg-slate-50",
    text: "text-slate-600",
    border: "border-slate-200",
    chip: "bg-slate-500",
  };
}

const statusConfig = {
  PAID: {
    label: "Lunas",
    icon: CheckCircle2,
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  PENDING: {
    label: "Menunggu",
    icon: Clock,
    badge: "bg-amber-50 text-amber-700 border-amber-200",
  },
  CANCELLED: {
    label: "Dibatalkan",
    icon: XCircle,
    badge: "bg-rose-50 text-rose-700 border-rose-200",
  },
  EXPIRED: {
    label: "Kedaluwarsa",
    icon: XCircle,
    badge: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export default function CustomerPaymentsPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    async function loadPayments() {
      try {
        const result = await customerApi.getOrders();
        const data = result?.orders || result?.data || [];
        setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || "Gagal mengambil riwayat pembayaran.");
      } finally {
        setLoading(false);
      }
    }
    loadPayments();
  }, []);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      const statusOk =
        statusFilter === "ALL" ||
        String(order.status || "").toUpperCase() === statusFilter;
      if (!statusOk) return false;
      if (!q) return true;

      const method = detectPaymentMethod(order);
      const haystack = [
        order.booking_code,
        order.concert_title,
        order.artist,
        order.status,
        method.label,
        method.full,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [orders, search, statusFilter]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#F7F6FA]">
        <LoaderCircle className="animate-spin text-[#7136A5]" size={32} />
        <p className="text-sm font-medium text-[#858092]">
          Memuat riwayat pembayaran...
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header & Title */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-[#241332] tracking-tight">
            Riwayat Pembayaran
          </h1>
          <p className="mt-2 text-sm text-[#858092]">
            Pantau status transaksi dan metode pembayaran tiket kamu.
          </p>
        </div>
      </div>

      {/* Toolbar (Search & Filter) */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A19AAA]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode booking, konser, atau metode..."
            className="w-full rounded-2xl border border-[#EAE5F0] bg-white py-3 pl-11 pr-11 text-sm font-medium text-[#241332] shadow-sm placeholder:text-[#A19AAA] focus:border-[#7136A5] focus:outline-none focus:ring-4 focus:ring-[#7136A5]/10"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[#F0ECF4] text-[#858092] transition hover:bg-[#E5DEF0]"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="relative shrink-0">
          <SlidersHorizontal
            size={16}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A19AAA]"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full appearance-none rounded-2xl border border-[#EAE5F0] bg-white py-3 pl-10 pr-10 text-sm font-bold text-[#241332] shadow-sm focus:border-[#7136A5] focus:outline-none focus:ring-4 focus:ring-[#7136A5]/10 sm:w-48"
          >
            <option value="ALL">Semua Status</option>
            <option value="PAID">Lunas</option>
            <option value="PENDING">Menunggu</option>
            <option value="CANCELLED">Dibatalkan</option>
            <option value="EXPIRED">Kedaluwarsa</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-600">
          {error}
        </div>
      )}

      {/* Daftar / Tabel */}
      <div className="overflow-hidden rounded-[24px] border border-[#EAE5F0] bg-white shadow-sm">
        {filteredOrders.length === 0 ? (
          <div className="p-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7F4FA]">
              <CreditCard className="text-[#C6A3DE]" size={32} />
            </div>
            <h3 className="mt-4 font-bold text-[#241332]">
              {orders.length === 0
                ? "Belum ada riwayat pembayaran"
                : "Tidak ada hasil yang cocok"}
            </h3>
            <p className="mt-1 text-sm text-[#858092]">
              {orders.length === 0
                ? "Transaksi tiket kamu akan muncul di sini."
                : "Coba sesuaikan kata kunci atau filter."}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#F0ECF4] bg-[#FBFAFC] text-[11px] uppercase tracking-wider text-[#A19AAA]">
                    <th className="px-6 py-5 font-bold">Kode Booking</th>
                    <th className="px-6 py-5 font-bold">Konser</th>
                    <th className="px-6 py-5 font-bold">Tanggal</th>
                    <th className="px-6 py-5 font-bold">Metode</th>
                    <th className="px-6 py-5 font-bold">Total</th>
                    <th className="px-6 py-5 font-bold">Status</th>
                    <th className="px-6 py-5 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => {
                    const s = String(order.status || "").toUpperCase();
                    const st = statusConfig[s] || statusConfig.PENDING;
                    const StIcon = st.icon;
                    const method = detectPaymentMethod(order);

                    return (
                      <tr
                        key={order.id}
                        className="border-b border-[#F5F2F8] transition hover:bg-[#FBFAFC] last:border-0"
                      >
                        <td className="px-6 py-5">
                          <span className="font-mono text-sm font-bold text-[#7136A5]">
                            {order.booking_code}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <p className="font-bold text-[#241332]">
                            {order.concert_title || "-"}
                          </p>
                          <p className="mt-0.5 text-xs text-[#858092]">
                            {order.artist || "-"}
                          </p>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-2 text-[#858092]">
                            <CalendarDays size={14} />
                            <span className="text-sm font-medium">
                              {dateFormat(order.created_at)}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div
                            className={`inline-flex items-center gap-2.5 rounded-xl border px-3 py-1.5 ${method.bg} ${method.border}`}
                          >
                            <span
                              className={`flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-black text-white shadow-sm ${method.chip}`}
                            >
                              {method.short}
                            </span>
                            <div className="leading-tight">
                              <p className={`text-xs font-bold ${method.text}`}>
                                {method.label}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <span className="font-black text-[#241332]">
                            {rupiah(order.total_amount)}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold ${st.badge}`}
                          >
                            <StIcon size={12} />
                            {st.label}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-right">
                          <Link
                            href={`/customer/orders/${order.id}`}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#F7F4FA] px-4 py-2 text-xs font-bold text-[#7136A5] transition hover:bg-[#7136A5] hover:text-white"
                          >
                            Detail <ChevronRight size={14} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-[#F0ECF4] md:hidden">
              {filteredOrders.map((order) => {
                const s = String(order.status || "").toUpperCase();
                const st = statusConfig[s] || statusConfig.PENDING;
                const StIcon = st.icon;
                const method = detectPaymentMethod(order);

                return (
                  <div key={order.id} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-sm font-bold text-[#7136A5]">
                          {order.booking_code}
                        </p>
                        <p className="mt-1 font-bold text-[#241332]">
                          {order.concert_title || "-"}
                        </p>
                        <p className="text-xs text-[#858092]">
                          {order.artist || "-"}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${st.badge}`}
                      >
                        <StIcon size={12} />
                        {st.label}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div
                        className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${method.bg} ${method.border}`}
                      >
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded text-[9px] font-black text-white ${method.chip}`}
                        >
                          {method.short}
                        </span>
                        <span className={`text-[11px] font-bold ${method.text}`}>
                          {method.label}
                        </span>
                      </div>
                      <span className="font-black text-[#241332]">
                        {rupiah(order.total_amount)}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs text-[#858092]">
                        <CalendarDays size={13} />
                        {dateFormat(order.created_at)}
                      </div>
                      <Link
                        href={`/customer/orders/${order.id}`}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#F7F4FA] px-3 py-2 text-xs font-bold text-[#7136A5]"
                      >
                        Detail <ChevronRight size={13} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}