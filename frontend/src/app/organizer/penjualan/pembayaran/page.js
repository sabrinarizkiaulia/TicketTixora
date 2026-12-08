
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Ticket,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  X,
  CalendarDays,
  User,
  CreditCard,
  Hash,
  MapPin,
  Receipt,
} from "lucide-react";

import { eoApi } from "@/lib/api";

const PAGE_LIMIT = 20;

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

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ticketStatusLabel(status) {
  const labels = {
    VALID: "Belum Digunakan",
    CHECKED_IN: "Sudah Check-in",
    CANCELLED: "Dibatalkan",
  };

  return labels[status] || status || "-";
}

function TicketStatus({ status }) {
  const styles = {
    VALID: "bg-emerald-50 text-emerald-700 border-emerald-200",
    CHECKED_IN: "bg-blue-50 text-blue-700 border-blue-200",
    CANCELLED: "bg-red-50 text-red-700 border-red-200",
  };

  const icons = {
    VALID: CheckCircle2,
    CHECKED_IN: CheckCircle2,
    CANCELLED: XCircle,
  };

  const Icon = icons[status] || AlertCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600 border-slate-200"
      }`}
    >
      <Icon size={13} />
      {ticketStatusLabel(status)}
    </span>
  );
}

function PaymentStatus() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
      <CheckCircle2 size={13} />
      Pembayaran Berhasil
    </span>
  );
}

function DetailItem({ label, value, icon: Icon }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
        {Icon && <Icon size={13} />}
        {label}
      </p>
      <p className="break-words text-sm font-semibold text-slate-800">
        {value || "-"}
      </p>
    </div>
  );
}

export default function PembayaranPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("SEMUA");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: PAGE_LIMIT,
    totalPages: 0,
  });

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const fetchTickets = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await eoApi.getSalesTickets({
        search: searchTerm.trim(),
        ticket_status: activeFilter,
        page,
        limit: PAGE_LIMIT,
      });

      if (!response?.success) {
        throw new Error(
          response?.message || "Gagal mengambil data penjualan."
        );
      }

      setTickets(Array.isArray(response.data) ? response.data : []);

      setPagination(
        response.pagination || {
          total: 0,
          page,
          limit: PAGE_LIMIT,
          totalPages: 0,
        }
      );
    } catch (err) {
      console.error("Fetch EO sales tickets error:", err);
      setTickets([]);
      setError(err.message || "Gagal mengambil data penjualan.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchTerm, activeFilter, page]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchTickets();
    }, 350);

    return () => clearTimeout(timeout);
  }, [fetchTickets]);

  const openDetail = async (ticketId) => {
    try {
      setSelectedTicket(null);
      setDetailError("");
      setDetailLoading(true);

      const response = await eoApi.getSalesTicketDetail(ticketId);

      if (!response?.success || !response?.data) {
        throw new Error(
          response?.message || "Detail tiket tidak ditemukan."
        );
      }

      setSelectedTicket(response.data);
    } catch (err) {
      console.error("Fetch ticket detail error:", err);
      setDetailError(err.message || "Gagal mengambil detail tiket.");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setSelectedTicket(null);
    setDetailError("");
    setDetailLoading(false);
  };

  const handleSearchChange = (value) => {
    setSearchTerm(value);
    setPage(1);
  };

  const handleFilterChange = (value) => {
    setActiveFilter(value);
    setPage(1);
  };

  const totalPages = Number(pagination.totalPages || 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-12">
      {/* HEADER */}
      <div className="rounded-2xl border border-[#E6E1EE] bg-gradient-to-r from-[#F7F5FA] to-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <div className="rounded-xl bg-[#6D3FC9]/10 p-2.5">
                <Receipt className="text-[#6D3FC9]" size={22} />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#6D3FC9]">
                Pengelolaan Penjualan
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#241B33]">
              Penjualan & Pembayaran
            </h1>

            <p className="mt-1 text-sm text-[#8A8199]">
              Daftar e-ticket yang telah berhasil dibayar oleh pembeli.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchTickets(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E6E1EE] bg-white px-4 py-2.5 text-sm font-semibold text-[#4C2A8C] transition hover:bg-[#F7F5FA] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Perbarui Data
          </button>
        </div>
      </div>

      {/* RINGKASAN */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E6E1EE] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#8A8199]">
                Total Tiket Terjual
              </p>
              <p className="mt-2 text-3xl font-bold text-[#241B33]">
                {loading ? "..." : Number(pagination.total || 0).toLocaleString("id-ID")}
              </p>
              <p className="mt-1 text-xs text-[#8A8199]">
                Tiket dari pesanan yang sudah dibayar
              </p>
            </div>
            <div className="rounded-2xl bg-[#6D3FC9]/10 p-3">
              <Ticket size={25} className="text-[#6D3FC9]" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E6E1EE] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#8A8199]">
                Status Pembayaran
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-700">
                LUNAS
              </p>
              <p className="mt-1 text-xs text-[#8A8199]">
                Seluruh tiket dalam daftar telah dibayar
              </p>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-3">
              <CheckCircle2 size={25} className="text-emerald-600" />
            </div>
          </div>
        </div>
      </div>

      {/* SEARCH DAN FILTER */}
      <div className="rounded-2xl border border-[#E6E1EE] bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8199]"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Cari kode tiket, booking, pembeli, konser..."
              className="w-full rounded-xl border border-[#E6E1EE] bg-[#F7F5FA]/60 py-2.5 pl-10 pr-4 text-sm text-[#241B33] outline-none transition placeholder:text-[#A69EAF] focus:border-[#6D3FC9] focus:ring-2 focus:ring-[#6D3FC9]/10"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { value: "SEMUA", label: "Semua Status" },
              { value: "VALID", label: "Belum Digunakan" },
              { value: "CHECKED_IN", label: "Sudah Check-in" },
              { value: "CANCELLED", label: "Dibatalkan" },
            ].map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => handleFilterChange(filter.value)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  activeFilter === filter.value
                    ? "bg-[#6D3FC9] text-white shadow-sm"
                    : "border border-[#E6E1EE] bg-white text-[#6B6278] hover:bg-[#F7F5FA]"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* JUMLAH DATA */}
      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-[#8A8199]">
          Menampilkan{" "}
          <span className="font-bold text-[#241B33]">
            {tickets.length}
          </span>{" "}
          dari{" "}
          <span className="font-bold text-[#241B33]">
            {Number(pagination.total || 0)}
          </span>{" "}
          tiket
        </p>
      </div>

      {/* DAFTAR TIKET */}
      <div className="overflow-hidden rounded-2xl border border-[#E6E1EE] bg-white shadow-sm">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-[#8A8199]">
            <Loader2 size={32} className="mb-3 animate-spin text-[#6D3FC9]" />
            <p className="text-sm font-medium">Memuat data penjualan...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <AlertCircle size={38} className="mb-3 text-red-500" />
            <h3 className="font-bold text-[#241B33]">
              Data gagal dimuat
            </h3>
            <p className="mt-1 max-w-lg text-sm text-red-600">
              {error}
            </p>
            <button
              type="button"
              onClick={() => fetchTickets(true)}
              className="mt-4 rounded-xl bg-[#6D3FC9] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4C2A8C]"
            >
              Coba Lagi
            </button>
          </div>
        ) : tickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
            <div className="mb-4 rounded-2xl bg-[#F7F5FA] p-4">
              <Ticket size={35} className="text-[#8A8199]" />
            </div>
            <h3 className="text-lg font-bold text-[#241B33]">
              Belum Ada Tiket Terjual
            </h3>
            <p className="mt-1 max-w-md text-sm text-[#8A8199]">
              Belum ada e-ticket dari pesanan yang berhasil dibayar,
              atau tidak ada data yang sesuai dengan pencarian.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="border-b border-[#E6E1EE] bg-[#F7F5FA]">
                  <tr className="text-xs font-bold uppercase tracking-wide text-[#8A8199]">
                    <th className="px-5 py-4">Informasi Tiket</th>
                    <th className="px-5 py-4">Pembeli</th>
                    <th className="px-5 py-4">Konser & Kategori</th>
                    <th className="px-5 py-4">Harga Tiket</th>
                    <th className="px-5 py-4">Status Tiket</th>
                    <th className="px-5 py-4">Pembayaran</th>
                    <th className="px-5 py-4">Waktu Bayar</th>
                    <th className="px-5 py-4 text-right">Detail</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0EDF4]">
                  {tickets.map((ticket) => (
                    <tr
                      key={ticket.ticket_id}
                      className="transition hover:bg-[#FBFAFD]"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-bold text-[#4C2A8C]">
                          {ticket.ticket_code}
                        </p>
                        <p className="mt-1 text-xs text-[#8A8199]">
                          Booking: {ticket.booking_code}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[#241B33]">
                          {ticket.customer_name}
                        </p>
                        <p className="mt-1 text-xs text-[#8A8199]">
                          {ticket.customer_email}
                        </p>
                      </td>

                      <td className="max-w-[210px] px-5 py-4">
                        <p className="truncate text-sm font-semibold text-[#241B33]">
                          {ticket.concert_title}
                        </p>
                        <p className="mt-1 text-xs text-[#8A8199]">
                          {ticket.category_name}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-bold text-[#241B33]">
                        {formatRupiah(ticket.unit_price)}
                      </td>

                      <td className="px-5 py-4">
                        <TicketStatus status={ticket.ticket_status} />
                      </td>

                      <td className="px-5 py-4">
                        <PaymentStatus />
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-xs text-[#6B6278]">
                        {formatDate(ticket.payment_time || ticket.paid_at)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openDetail(ticket.ticket_id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E1EE] bg-white px-3 py-2 text-xs font-bold text-[#6D3FC9] transition hover:border-[#6D3FC9] hover:bg-[#F7F5FA]"
                        >
                          <Eye size={14} />
                          Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            {totalPages > 1 && (
              <div className="flex flex-col gap-3 border-t border-[#E6E1EE] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#8A8199]">
                  Halaman {page} dari {totalPages}
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                    className="rounded-lg border border-[#E6E1EE] px-3 py-2 text-xs font-semibold text-[#6B6278] hover:bg-[#F7F5FA] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Sebelumnya
                  </button>

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((current) => current + 1)}
                    className="rounded-lg bg-[#6D3FC9] px-3 py-2 text-xs font-semibold text-white hover:bg-[#4C2A8C] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Selanjutnya
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* MODAL DETAIL */}
      {(detailLoading || detailError || selectedTicket) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#241B33]/50 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeDetail();
          }}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E6E1EE] bg-white px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#241B33]">
                  Detail Penjualan Tiket
                </h2>
                <p className="mt-0.5 text-xs text-[#8A8199]">
                  Informasi e-ticket dan transaksi pembayaran
                </p>
              </div>

              <button
                type="button"
                onClick={closeDetail}
                className="rounded-lg p-2 text-[#8A8199] transition hover:bg-[#F7F5FA] hover:text-[#241B33]"
              >
                <X size={20} />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex flex-col items-center py-20 text-[#8A8199]">
                <Loader2 size={30} className="mb-3 animate-spin text-[#6D3FC9]" />
                <p className="text-sm">Mengambil detail tiket...</p>
              </div>
            ) : detailError ? (
              <div className="px-6 py-12 text-center">
                <AlertCircle size={35} className="mx-auto mb-3 text-red-500" />
                <p className="text-sm font-semibold text-red-600">
                  {detailError}
                </p>
                <button
                  type="button"
                  onClick={closeDetail}
                  className="mt-4 rounded-xl bg-[#6D3FC9] px-4 py-2 text-sm font-semibold text-white"
                >
                  Tutup
                </button>
              </div>
            ) : selectedTicket ? (
              <div className="space-y-5 p-5">
                {/* STATUS */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F7F5FA] p-4">
                  <div>
                    <p className="text-xs text-[#8A8199]">
                      Kode E-Ticket
                    </p>
                    <p className="mt-1 break-all text-base font-bold text-[#4C2A8C]">
                      {selectedTicket.ticket_code}
                    </p>
                  </div>

                  <TicketStatus status={selectedTicket.ticket_status} />
                </div>

                {/* DATA TIKET */}
                <section>
                  <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#241B33]">
                    <Ticket size={17} className="text-[#6D3FC9]" />
                    Informasi Tiket
                  </h3>

                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E6E1EE] p-4 sm:grid-cols-2">
                    <DetailItem
                      label="Nama Konser"
                      value={selectedTicket.concert_title}
                      icon={Ticket}
                    />
                    <DetailItem
                      label="Kategori Tiket"
                      value={selectedTicket.category_name}
                    />
                    <DetailItem
                      label="Harga per Tiket"
                      value={formatRupiah(selectedTicket.unit_price)}
                    />
                    <DetailItem
                      label="Kode Booking"
                      value={selectedTicket.booking_code}
                      icon={Hash}
                    />
                    <DetailItem
                      label="Tanggal Konser"
                      value={formatDate(selectedTicket.event_date)}
                      icon={CalendarDays}
                    />
                    <DetailItem
                      label="Lokasi / Venue"
                      value={
                        selectedTicket.venue ||
                        selectedTicket.location
                      }
                      icon={MapPin}
                    />
                    {selectedTicket.checked_in_at && (
                      <DetailItem
                        label="Waktu Check-in"
                        value={formatDate(selectedTicket.checked_in_at)}
                        icon={Clock}
                      />
                    )}
                  </div>
                </section>

                {/* DATA PEMBELI */}
                <section>
                  <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#241B33]">
                    <User size={17} className="text-[#6D3FC9]" />
                    Informasi Pembeli
                  </h3>

                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E6E1EE] p-4 sm:grid-cols-2">
                    <DetailItem
                      label="Nama Pembeli"
                      value={selectedTicket.customer_name}
                    />
                    <DetailItem
                      label="Email"
                      value={selectedTicket.customer_email}
                    />
                  </div>
                </section>

                {/* DATA PEMBAYARAN */}
                <section>
                  <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#241B33]">
                    <CreditCard size={17} className="text-[#6D3FC9]" />
                    Informasi Pembayaran
                  </h3>

                  <div className="space-y-4 rounded-xl border border-[#E6E1EE] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#8A8199]">
                          Status Pembayaran
                        </p>
                        <div className="mt-2">
                          <PaymentStatus />
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-xs text-[#8A8199]">
                          Harga Tiket Ini
                        </p>
                        <p className="mt-1 text-lg font-bold text-[#4C2A8C]">
                          {formatRupiah(selectedTicket.unit_price)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-t border-[#F0EDF4] pt-4 sm:grid-cols-2">
                      <DetailItem
                        label="Metode Pembayaran"
                        value={selectedTicket.payment_type}
                        icon={CreditCard}
                      />
                      <DetailItem
                        label="Penyedia Pembayaran"
                        value={selectedTicket.payment_provider || "MIDTRANS"}
                      />
                      <DetailItem
                        label="ID Transaksi Midtrans"
                        value={selectedTicket.transaction_id}
                        icon={Hash}
                      />
                      <DetailItem
                        label="Waktu Pembayaran"
                        value={formatDate(
                          selectedTicket.payment_time ||
                          selectedTicket.paid_at
                        )}
                        icon={Clock}
                      />
                      <DetailItem
                        label="Status Transaksi Midtrans"
                        value={selectedTicket.transaction_status}
                      />
                      <DetailItem
                        label="Status Fraud"
                        value={selectedTicket.fraud_status}
                      />
                      <DetailItem
                        label="Total Pesanan"
                        value={formatRupiah(selectedTicket.order_total)}
                      />
                    </div>
                  </div>
                </section>

                <div className="flex justify-end border-t border-[#E6E1EE] pt-4">
                  <button
                    type="button"
                    onClick={closeDetail}
                    className="rounded-xl bg-[#6D3FC9] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4C2A8C]"
                  >
                    Tutup Detail
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
