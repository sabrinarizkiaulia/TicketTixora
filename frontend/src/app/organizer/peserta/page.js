"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getSession } from "next-auth/react";
import {
  Users,
  UserRound,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock3,
  XCircle,
  CalendarDays,
  MapPin,
  Mail,
  Ticket,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  AlertCircle,
  Filter,
  ClipboardCheck,
  Hash,
  ShoppingBag,
  Layers3,
  ChevronUp,
} from "lucide-react";

import { API_BASE, getToken } from "@/lib/api";

const PAGE_SIZE = 8;

// ============================================
// FORMAT TANGGAL
// ============================================

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value) {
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

// ============================================
// STATUS TIKET
// ============================================

function normalizeStatus(status) {
  const value = String(status || "").toUpperCase();

  if (value === "CHECKED_IN") return "CHECKED_IN";
  if (value === "CANCELLED") return "CANCELLED";

  return "VALID";
}

function StatusBadge({ status }) {
  const normalized = normalizeStatus(status);

  const config = {
    VALID: {
      label: "Belum Check-in",
      icon: Clock3,
      className: "border-amber-300 bg-amber-100 text-amber-800",
    },
    CHECKED_IN: {
      label: "Sudah Check-in",
      icon: CheckCircle2,
      className: "border-emerald-300 bg-emerald-100 text-emerald-800",
    },
    CANCELLED: {
      label: "Dibatalkan",
      icon: XCircle,
      className: "border-rose-300 bg-rose-100 text-rose-800",
    },
  };

  const item = config[normalized];
  const Icon = item.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${item.className}`}
    >
      <Icon size={13} />
      {item.label}
    </span>
  );
}

// ============================================
// SUMMARY CARD — warna mencolok, teks putih
// ============================================

function SummaryCard({ title, value, description, icon: Icon, accent }) {
  const styles = {
    blue: {
      card: "bg-blue-500 border-blue-600 shadow-blue-500/25",
      icon: "bg-white/20 text-white",
      value: "text-white",
      label: "text-blue-50",
      description: "text-blue-100",
    },
    violet: {
      card: "bg-violet-500 border-violet-600 shadow-violet-500/25",
      icon: "bg-white/20 text-white",
      value: "text-white",
      label: "text-violet-50",
      description: "text-violet-100",
    },
    emerald: {
      card: "bg-emerald-500 border-emerald-600 shadow-emerald-500/25",
      icon: "bg-white/20 text-white",
      value: "text-white",
      label: "text-emerald-50",
      description: "text-emerald-100",
    },
    amber: {
      card: "bg-amber-500 border-amber-600 shadow-amber-500/25",
      icon: "bg-white/20 text-white",
      value: "text-white",
      label: "text-amber-50",
      description: "text-amber-100",
    },
  };

  const style = styles[accent] || styles.violet;

  return (
    <div
      className={`rounded-2xl border p-5 shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-xl ${style.card}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-sm font-semibold ${style.label}`}>{title}</p>

          <p className={`mt-3 text-3xl font-extrabold tracking-tight ${style.value}`}>
            {value}
          </p>

          <p className={`mt-1 text-xs ${style.description}`}>{description}</p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${style.icon}`}
        >
          <Icon size={21} strokeWidth={2} />
        </div>
      </div>
    </div>
  );
}

// ============================================
// DETAIL ROW
// ============================================

function DetailRow({ label, value, icon: Icon }) {
  return (
    <div className="flex items-start gap-3 border-b border-slate-200 py-3 last:border-0">
      {Icon && (
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
          <Icon size={15} />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{label}</p>

        <p className="mt-1 break-all text-sm font-bold text-slate-800">
          {value || "-"}
        </p>
      </div>
    </div>
  );
}

// ============================================
// EMPTY STATE
// ============================================

function EmptyState({ filtered }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
        <Users size={30} strokeWidth={1.8} />
      </div>

      <h3 className="mt-4 text-base font-bold text-slate-800">
        {filtered ? "Booking tidak ditemukan" : "Belum ada booking"}
      </h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        {filtered
          ? "Tidak ada booking yang sesuai dengan pencarian atau filter."
          : "Booking akan muncul setelah pembayaran berhasil dan e-ticket diterbitkan."}
      </p>
    </div>
  );
}

// ============================================
// BOOKING GROUPING
// ============================================

function getBookingKey(item, index) {
  const booking = item.booking_code
    ? String(item.booking_code)
    : `TICKET-${item.ticket_id || item.id || index}`;

  return `${booking}-${item.concert_id || "NO-CONCERT"}`;
}

function groupParticipants(rows) {
  const map = new Map();

  rows.forEach((item, index) => {
    const key = getBookingKey(item, index);

    if (!map.has(key)) {
      map.set(key, {
        key,
        bookingCode: item.booking_code || "-",
        buyerName: item.attendee_name || "-",
        buyerEmail: item.attendee_email || "-",
        concertId: item.concert_id,
        concertTitle: item.concert_title || "-",
        eventDate: item.event_date,
        venue: item.venue,
        tickets: [],
      });
    }

    map.get(key).tickets.push(item);
  });

  return Array.from(map.values());
}

// ============================================
// BOOKING STATUS SUMMARY
// ============================================

function BookingStatusSummary({ tickets }) {
  const checkedIn = tickets.filter(
    (item) => normalizeStatus(item.ticket_status) === "CHECKED_IN"
  ).length;

  const cancelled = tickets.filter(
    (item) => normalizeStatus(item.ticket_status) === "CANCELLED"
  ).length;

  const valid = tickets.filter(
    (item) => normalizeStatus(item.ticket_status) === "VALID"
  ).length;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="rounded-lg border border-emerald-300 bg-emerald-100 px-2.5 py-1.5 text-xs font-bold text-emerald-800">
        {checkedIn} hadir
      </span>

      <span className="rounded-lg border border-amber-300 bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-800">
        {valid} belum hadir
      </span>

      {cancelled > 0 && (
        <span className="rounded-lg border border-rose-300 bg-rose-100 px-2.5 py-1.5 text-xs font-bold text-rose-800">
          {cancelled} dibatalkan
        </span>
      )}
    </div>
  );
}

// ============================================
// MAIN PAGE
// ============================================

export default function DataPesertaPage() {
  const [participants, setParticipants] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedConcert, setSelectedConcert] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const [currentPage, setCurrentPage] = useState(1);
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [expandedBookings, setExpandedBookings] = useState([]);

  // ============================================
  // FETCH DATA PESERTA
  // ============================================

  const fetchParticipants = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const session = await getSession();

      const token =
        getToken() ||
        session?.accessToken ||
        session?.user?.accessToken;

      if (!token) {
        throw new Error(
          "Sesi login tidak ditemukan. Silakan login kembali."
        );
      }

      const response = await fetch(`${API_BASE}/eo/attendees`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengambil data peserta."
        );
      }

      let rows = [];

      if (Array.isArray(result)) {
        rows = result;
      } else if (Array.isArray(result.data)) {
        rows = result.data;
      } else if (Array.isArray(result.data?.data)) {
        rows = result.data.data;
      } else if (Array.isArray(result.attendees)) {
        rows = result.attendees;
      }

      // Hanya tampilkan tiket dari pesanan yang sudah dibayar.
      rows = rows.filter((item) => {
        if (!item.order_status) return true;

        return String(item.order_status).toUpperCase() === "PAID";
      });

      setParticipants(rows);
      setCurrentPage(1);
      setExpandedBookings([]);
    } catch (err) {
      console.error("FETCH DATA PESERTA ERROR:", err);

      setParticipants([]);
      setError(
        err.message || "Terjadi kesalahan saat mengambil data peserta."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  // ============================================
  // DAFTAR KONSER
  // ============================================

  const concerts = useMemo(() => {
    const map = new Map();

    participants.forEach((item) => {
      if (item.concert_id === undefined || item.concert_id === null) {
        return;
      }

      const id = String(item.concert_id);

      if (!map.has(id)) {
        map.set(id, {
          id,
          title: item.concert_title || "Konser tanpa nama",
        });
      }
    });

    return Array.from(map.values());
  }, [participants]);

  // ============================================
  // FILTER PESERTA
  // ============================================

  const filteredParticipants = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return participants.filter((item) => {
      const searchable = [
        item.ticket_code,
        item.booking_code,
        item.attendee_name,
        item.attendee_email,
        item.concert_title,
        item.category_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !keyword || searchable.includes(keyword);

      const matchesConcert =
        selectedConcert === "ALL" ||
        String(item.concert_id) === selectedConcert;

      const matchesStatus =
        selectedStatus === "ALL" ||
        normalizeStatus(item.ticket_status) === selectedStatus;

      return matchesSearch && matchesConcert && matchesStatus;
    });
  }, [participants, search, selectedConcert, selectedStatus]);

  // ============================================
  // GROUP BOOKING
  // ============================================

  const allBookings = useMemo(
    () => groupParticipants(participants),
    [participants]
  );

  const filteredBookings = useMemo(
    () => groupParticipants(filteredParticipants),
    [filteredParticipants]
  );

  // ============================================
  // STATISTIK PESERTA
  // ============================================

  const stats = useMemo(() => {
    const checkedIn = participants.filter(
      (item) => normalizeStatus(item.ticket_status) === "CHECKED_IN"
    ).length;

    const valid = participants.filter(
      (item) => normalizeStatus(item.ticket_status) === "VALID"
    ).length;

    const cancelled = participants.filter(
      (item) => normalizeStatus(item.ticket_status) === "CANCELLED"
    ).length;

    return {
      tickets: participants.length,
      bookings: allBookings.length,
      checkedIn,
      valid,
      cancelled,
    };
  }, [participants, allBookings]);

  // ============================================
  // PAGINATION
  // ============================================

  const totalPages = Math.max(
    1,
    Math.ceil(filteredBookings.length / PAGE_SIZE)
  );

  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;

    return filteredBookings.slice(start, start + PAGE_SIZE);
  }, [filteredBookings, currentPage]);

  // ============================================
  // ACTIONS
  // ============================================

  const toggleBooking = (key) => {
    setExpandedBookings((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key]
    );
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedConcert("ALL");
    setSelectedStatus("ALL");
    setCurrentPage(1);
    setExpandedBookings([]);
  };

  const hasFilter =
    search.trim() !== "" ||
    selectedConcert !== "ALL" ||
    selectedStatus !== "ALL";

  const startNumber =
    filteredBookings.length === 0
      ? 0
      : (currentPage - 1) * PAGE_SIZE + 1;

  const endNumber = Math.min(
    currentPage * PAGE_SIZE,
    filteredBookings.length
  );

  const attendancePercentage =
    stats.tickets > 0
      ? Math.round((stats.checkedIn / stats.tickets) * 100)
      : 0;

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-7">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* HEADER */}
        <div className="overflow-hidden rounded-2xl bg-[#241B33] shadow-xl">
          <div className="relative flex flex-col justify-between gap-5 p-6 md:flex-row md:items-center md:p-8">
            <div className="absolute -right-12 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />

            <div className="absolute -bottom-28 right-44 h-52 w-52 rounded-full bg-violet-500/25 blur-2xl" />

            <div className="relative z-10">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-200">
                <ClipboardCheck size={15} />
                Manajemen Kehadiran
              </div>

              <h1 className="text-2xl font-extrabold text-white md:text-3xl">
                Data Peserta
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-violet-100/80">
                Kelola booking dan pantau setiap e-ticket serta status
                kehadiran peserta konser Anda.
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <p className="text-xs font-semibold text-violet-100/80">
                  Total booking
                </p>

                <p className="mt-1 text-2xl font-extrabold text-white">
                  {loading ? "..." : stats.bookings.toLocaleString("id-ID")}
                </p>
              </div>

              <button
                type="button"
                onClick={() => fetchParticipants(true)}
                disabled={loading || refreshing}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-violet-700 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />
                {refreshing ? "Memuat..." : "Perbarui"}
              </button>
            </div>
          </div>
        </div>

        {/* SUMMARY */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Booking"
            value={loading ? "..." : stats.bookings}
            description="Jumlah transaksi pemesanan"
            icon={ShoppingBag}
            accent="blue"
          />

          <SummaryCard
            title="Total E-ticket"
            value={loading ? "..." : stats.tickets}
            description="Jumlah tiket yang diterbitkan"
            icon={Ticket}
            accent="violet"
          />

          <SummaryCard
            title="Sudah Check-in"
            value={loading ? "..." : stats.checkedIn}
            description="Tiket yang sudah digunakan"
            icon={CheckCircle2}
            accent="emerald"
          />

          <SummaryCard
            title="Belum Check-in"
            value={loading ? "..." : stats.valid}
            description="Tiket yang belum digunakan"
            icon={Clock3}
            accent="amber"
          />
        </div>

        {/* ATTENDANCE OVERVIEW */}
        <div className="rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 to-blue-50 p-5 shadow-sm md:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-slate-800">
                Ringkasan Kehadiran
              </h2>

              <p className="mt-1 text-xs text-slate-600">
                Persentase e-ticket yang sudah digunakan untuk check-in.
              </p>
            </div>

            <p className="text-sm font-extrabold text-violet-700">
              {stats.tickets > 0
                ? `${attendancePercentage}% sudah hadir`
                : "Belum ada data"}
            </p>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-white shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-500"
              style={{ width: `${attendancePercentage}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-5 text-xs font-medium text-slate-700">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Sudah hadir: {stats.checkedIn}
            </span>

            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              Belum hadir: {stats.valid}
            </span>

            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              Dibatalkan: {stats.cancelled}
            </span>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />

            <div className="flex-1">
              <p className="font-bold">Data peserta gagal dimuat</p>

              <p className="mt-1">{error}</p>

              <button
                type="button"
                onClick={() => fetchParticipants()}
                className="mt-2 font-bold underline"
              >
                Coba lagi
              </button>
            </div>
          </div>
        )}

        {/* BOOKING LIST */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* LIST HEADER */}
          <div className="border-b border-slate-200 p-5 md:p-6">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-violet-100 p-2 text-violet-600">
                    <Layers3 size={18} />
                  </div>

                  <h2 className="text-lg font-bold text-slate-800">
                    Daftar Booking
                  </h2>
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  Satu booking ditampilkan satu kali. Buka booking untuk
                  melihat setiap e-ticket di dalamnya.
                </p>
              </div>

              <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
                {filteredBookings.length} booking ditemukan
              </div>
            </div>

            {/* FILTERS */}
            <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-[1fr_220px_200px]">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                    setExpandedBookings([]);
                  }}
                  placeholder="Cari nama, email, kode booking, kode tiket..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <select
                value={selectedConcert}
                onChange={(e) => {
                  setSelectedConcert(e.target.value);
                  setCurrentPage(1);
                  setExpandedBookings([]);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              >
                <option value="ALL">Semua Konser</option>

                {concerts.map((concert) => (
                  <option key={concert.id} value={concert.id}>
                    {concert.title}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setCurrentPage(1);
                  setExpandedBookings([]);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              >
                <option value="ALL">Semua Kehadiran</option>
                <option value="VALID">Belum Check-in</option>
                <option value="CHECKED_IN">Sudah Check-in</option>
                <option value="CANCELLED">Dibatalkan</option>
              </select>
            </div>

            {hasFilter && (
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Filter size={13} />
                  Filter sedang diterapkan
                </p>

                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-bold text-violet-600 hover:underline"
                >
                  Hapus semua filter
                </button>
              </div>
            )}
          </div>

          {/* BOOKING ITEMS */}
          <div className="divide-y divide-slate-200">
            {loading ? (
              <div className="px-5 py-16 text-center">
                <Loader2
                  size={28}
                  className="mx-auto animate-spin text-violet-500"
                />

                <p className="mt-3 text-sm text-slate-500">
                  Mengambil data booking...
                </p>
              </div>
            ) : paginatedBookings.length === 0 ? (
              <EmptyState filtered={hasFilter} />
            ) : (
              paginatedBookings.map((booking) => {
                const expanded = expandedBookings.includes(booking.key);

                return (
                  <div key={booking.key} className="bg-white">
                    {/* BOOKING SUMMARY */}
                    <div className="p-5 transition hover:bg-slate-50 md:p-6">
                      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                            <UserRound size={20} strokeWidth={2} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-slate-800">
                                {booking.buyerName}
                              </h3>

                              <span className="rounded-md bg-blue-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">
                                Pemesan
                              </span>
                            </div>

                            <p className="mt-1 flex items-center gap-1.5 break-all text-xs text-slate-500">
                              <Mail size={12} />
                              {booking.buyerEmail}
                            </p>

                            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                              <span className="flex items-center gap-1.5">
                                <Hash size={13} />
                                Booking:{" "}
                                <strong className="text-blue-700">
                                  {booking.bookingCode}
                                </strong>
                              </span>

                              <span className="flex items-center gap-1.5">
                                <CalendarDays size={13} />
                                {formatDate(booking.eventDate)}
                              </span>

                              <span className="flex items-center gap-1.5">
                                <MapPin size={13} />
                                {booking.venue || "-"}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 xl:justify-end">
                          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                            <p className="text-[11px] text-slate-500">
                              Jumlah e-ticket
                            </p>

                            <p className="mt-1 flex items-center gap-2 text-xl font-extrabold text-slate-800">
                              <Ticket size={17} className="text-violet-600" />
                              {booking.tickets.length}
                            </p>
                          </div>

                          <div className="min-w-[170px]">
                            <BookingStatusSummary tickets={booking.tickets} />
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleBooking(booking.key)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-violet-700"
                          >
                            {expanded ? (
                              <>
                                Tutup Tiket
                                <ChevronUp size={15} />
                              </>
                            ) : (
                              <>
                                Lihat Tiket
                                <ChevronDown size={15} />
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-slate-200 pt-3">
                        <p className="text-xs font-semibold text-slate-500">
                          Konser
                        </p>

                        <p className="mt-1 text-sm font-bold text-slate-800">
                          {booking.concertTitle}
                        </p>
                      </div>
                    </div>

                    {/* TICKET DETAILS */}
                    {expanded && (
                      <div className="border-t border-blue-200 bg-blue-50 px-5 py-5 md:px-6">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <div>
                            <h4 className="text-sm font-bold text-slate-800">
                              Daftar E-ticket
                            </h4>

                            <p className="mt-1 text-xs text-slate-600">
                              Status check-in dikelola per tiket.
                            </p>
                          </div>

                          <span className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-blue-700">
                            {booking.tickets.length} tiket
                          </span>
                        </div>

                        <div className="space-y-3">
                          {booking.tickets.map((item, index) => (
                            <div
                              key={
                                item.ticket_id ||
                                item.id ||
                                item.ticket_code ||
                                index
                              }
                              className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300 lg:flex-row lg:items-center lg:justify-between"
                            >
                              <div className="flex min-w-0 items-start gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                                  <Ticket size={17} />
                                </div>

                                <div className="min-w-0">
                                  <p className="break-all text-sm font-bold text-violet-700">
                                    {item.ticket_code || "-"}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {item.category_name || "Kategori tiket"}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-400">
                                    Tiket #{index + 1}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-3">
                                <StatusBadge status={item.ticket_status} />

                                <span className="text-xs font-medium text-slate-500">
                                  {item.checked_in_at
                                    ? formatDateTime(item.checked_in_at)
                                    : "Belum check-in"}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => setSelectedParticipant(item)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-white px-3 py-2 text-xs font-bold text-violet-700 transition hover:border-violet-500 hover:bg-violet-50"
                                >
                                  <Eye size={14} />
                                  Detail
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* PAGINATION */}
          {!loading && filteredBookings.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Menampilkan{" "}
                <span className="font-bold text-slate-800">
                  {startNumber}-{endNumber}
                </span>{" "}
                dari{" "}
                <span className="font-bold text-slate-800">
                  {filteredBookings.length}
                </span>{" "}
                booking
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => {
                    setCurrentPage((page) => page - 1);
                    setExpandedBookings([]);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-violet-600 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                </button>

                <span className="px-2 text-xs font-bold text-violet-700">
                  {currentPage} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => {
                    setCurrentPage((page) => page + 1);
                    setExpandedBookings([]);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-violet-600 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* TICKET DETAIL MODAL */}
        {selectedParticipant && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedParticipant(null);
              }
            }}
          >
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
              {/* MODAL HEADER */}
              <div className="relative overflow-hidden bg-[#241B33] px-6 py-6">
                <div className="absolute -right-8 -top-16 h-40 w-40 rounded-full border-[20px] border-white/5" />

                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-violet-200">
                      Detail E-ticket
                    </p>

                    <h2 className="mt-2 text-xl font-extrabold text-white">
                      Informasi Tiket
                    </h2>

                    <p className="mt-1 text-sm text-violet-100/80">
                      Informasi pemegang tiket dan riwayat kehadiran.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedParticipant(null)}
                    className="rounded-lg bg-white/10 p-2 text-white transition hover:bg-white/20"
                  >
                    <X size={19} />
                  </button>
                </div>
              </div>

              <div className="space-y-5 p-6">
                {/* PROFILE */}
                <div className="flex items-center gap-4 rounded-xl border border-violet-200 bg-violet-50 p-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-200 text-violet-700">
                    <UserRound size={27} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-base font-bold text-slate-800">
                      {selectedParticipant.attendee_name || "-"}
                    </h3>

                    <p className="mt-1 break-all text-xs text-slate-600">
                      {selectedParticipant.attendee_email || "-"}
                    </p>

                    <div className="mt-2">
                      <StatusBadge status={selectedParticipant.ticket_status} />
                    </div>
                  </div>
                </div>

                {/* TICKET */}
                <section>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                    <Ticket size={17} className="text-violet-600" />
                    Informasi Tiket
                  </h3>

                  <div className="rounded-xl border border-violet-200 bg-violet-50/50 px-4">
                    <DetailRow
                      label="Kode E-ticket"
                      value={selectedParticipant.ticket_code}
                      icon={Hash}
                    />

                    <DetailRow
                      label="Kode Booking"
                      value={selectedParticipant.booking_code}
                      icon={Ticket}
                    />

                    <DetailRow
                      label="Kategori Tiket"
                      value={selectedParticipant.category_name}
                    />

                    <DetailRow
                      label="Tanggal Tiket Dibuat"
                      value={formatDateTime(selectedParticipant.ticket_created_at)}
                      icon={CalendarDays}
                    />
                  </div>
                </section>

                {/* CONCERT */}
                <section>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                    <CalendarDays size={17} className="text-blue-600" />
                    Informasi Konser
                  </h3>

                  <div className="rounded-xl border border-blue-200 bg-blue-50/50 px-4">
                    <DetailRow
                      label="Nama Konser"
                      value={selectedParticipant.concert_title}
                    />

                    <DetailRow
                      label="Tanggal Konser"
                      value={formatDate(selectedParticipant.event_date)}
                    />

                    <DetailRow
                      label="Waktu Konser"
                      value={selectedParticipant.event_time}
                    />

                    <DetailRow
                      label="Lokasi"
                      value={selectedParticipant.venue}
                      icon={MapPin}
                    />
                  </div>
                </section>

                {/* ATTENDANCE */}
                <section>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                    <ClipboardCheck size={17} className="text-teal-600" />
                    Riwayat Kehadiran
                  </h3>

                  <div className="rounded-xl border border-teal-200 bg-teal-50/50 px-4">
                    <DetailRow
                      label="Status Kehadiran"
                      value={
                        normalizeStatus(selectedParticipant.ticket_status) === "CHECKED_IN"
                          ? "Sudah Check-in"
                          : normalizeStatus(selectedParticipant.ticket_status) === "CANCELLED"
                            ? "Dibatalkan"
                            : "Belum Check-in"
                      }
                    />

                    <DetailRow
                      label="Waktu Check-in"
                      value={formatDateTime(selectedParticipant.checked_in_at)}
                      icon={Clock3}
                    />
                  </div>
                </section>

                <div className="flex justify-end border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedParticipant(null)}
                    className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-violet-700"
                  >
                    Tutup Detail
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}