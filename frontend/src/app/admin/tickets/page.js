"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ticket,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  LoaderCircle,
  ChevronRight,
  QrCode,
  User,
  CalendarDays,
  MapPin,
  Music2,
  X,
  ScanLine,
} from "lucide-react";
// Import library QR Code
import { QRCodeSVG } from "qrcode.react";

import { apiRequest } from "@/lib/api";
import { formatTanggal } from "@/lib/formatter";

// ==========================================
// HELPER BADGE STATUS
// ==========================================
const getStatusBadge = (status) => {
  const val = String(status || "").toUpperCase();
  if (["VALID", "ACTIVE"].includes(val)) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
        <CheckCircle2 size={14} /> Valid
      </span>
    );
  }
  if (["USED", "CHECKED_IN"].includes(val)) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <ScanLine size={14} /> Sudah Digunakan
      </span>
    );
  }
  if (["CANCELLED", "EXPIRED", "INVALID"].includes(val)) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
        <XCircle size={14} /> Dibatalkan
      </span>
    );
  }
  return <span>{status}</span>;
};

// ==========================================
// KOMPONEN DETAIL MODAL
// ==========================================
function TicketDetailModal({ ticket, onClose }) {
  if (!ticket) return null;

  // Ambil token QR dari BE (mengakomodasi beberapa nama field)
  const qrValue = ticket.qr_token || ticket.qr_code || ticket.ticket_code;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* HEADER MODAL */}
        <div className="flex items-center justify-between bg-blue-600 px-5 py-4 text-white">
          <h2 className="text-lg font-bold">E-Tiket Resmi</h2>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 transition hover:bg-white/20"
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[calc(90vh-64px)] overflow-y-auto">
          {/* QR CODE AREA */}
          <div className="flex flex-col items-center justify-center bg-slate-50 p-8 text-center border-b-2 border-dashed border-slate-200">
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              {/* Render QR Code menggunakan SVG dari library */}
              {qrValue ? (
                <QRCodeSVG 
                  value={qrValue} 
                  size={160}
                  level={"H"}
                  includeMargin={true}
                />
              ) : (
                <div className="flex h-40 w-40 flex-col items-center justify-center text-slate-400">
                  <QrCode size={60} className="mb-2 opacity-50" />
                  <span className="text-xs">QR tidak tersedia</span>
                </div>
              )}
            </div>
            <p className="mt-4 font-mono text-xl font-black tracking-widest text-slate-900">
              {ticket.ticket_code}
            </p>
            <div className="mt-2">{getStatusBadge(ticket.status)}</div>
          </div>

          <div className="p-5 space-y-6">
            {/* INFORMASI KONSER */}
            <div>
              <h3 className="mb-3 text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Detail Event
              </h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Music2 size={18} className="text-blue-500 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-500">Nama Konser</p>
                    <p className="text-sm font-semibold text-slate-800">{ticket.concert_title}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-start gap-3">
                    <Ticket size={18} className="text-blue-500 mt-0.5" />
                    <div>
                      <p className="text-xs text-slate-500">Kategori</p>
                      <p className="text-sm font-semibold text-slate-800">{ticket.category_name}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CalendarDays size={18} className="text-blue-500 mt-0.5" />
                    <div>
                      <p className="text-xs text-slate-500">Tanggal Event</p>
                      <p className="text-sm font-semibold text-slate-800">
                        {formatTanggal(ticket.event_date)}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin size={18} className="text-blue-500 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-500">Lokasi (Venue)</p>
                    <p className="text-sm font-semibold text-slate-800">{ticket.venue}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* INFORMASI PEMBELI */}
            <div>
              <h3 className="mb-3 text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                Data Pemegang Tiket
              </h3>
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                  <User size={20} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-900">{ticket.customer_name}</p>
                  <p className="text-xs text-slate-500">{ticket.customer_email}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-100 px-3 py-2 text-xs">
                <span className="text-slate-500">Kode Pesanan:</span>
                <span className="font-mono font-bold text-slate-800">{ticket.booking_code}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// MAIN PAGE
// ==========================================
export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedTicket, setSelectedTicket] = useState(null);

  // ==========================================
  // FETCH DATA
  // ==========================================
  const fetchTickets = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      
      setError("");

      const response = await apiRequest("/admin/tickets", { method: "GET" });

      if (!response?.success) {
        throw new Error(response?.message || "Gagal mengambil data E-Tiket");
      }

      const data = Array.isArray(response.data) 
        ? response.data 
        : Array.isArray(response.tickets) 
          ? response.tickets 
          : [];
          
      setTickets(data);
    } catch (err) {
      console.error("Fetch tickets error:", err);
      setError(err.message || "Terjadi kesalahan saat memuat data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  // ==========================================
  // STATISTIK
  // ==========================================
  const stats = useMemo(() => {
    let total = tickets.length;
    let valid = 0;
    let used = 0;
    let cancelled = 0;

    tickets.forEach((t) => {
      const status = String(t.status).toUpperCase();
      if (["VALID", "ACTIVE"].includes(status)) valid++;
      else if (["USED", "CHECKED_IN"].includes(status)) used++;
      else if (["CANCELLED", "EXPIRED", "INVALID"].includes(status)) cancelled++;
    });

    return { total, valid, used, cancelled };
  }, [tickets]);

  // ==========================================
  // FILTER & SEARCH
  // ==========================================
  const filteredTickets = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return tickets.filter((t) => {
      const matchesSearch = !keyword || 
        (t.ticket_code || "").toLowerCase().includes(keyword) ||
        (t.customer_name || "").toLowerCase().includes(keyword) ||
        (t.concert_title || "").toLowerCase().includes(keyword) ||
        (t.organizer_name || "").toLowerCase().includes(keyword);

      let matchesStatus = true;
      if (statusFilter !== "ALL") {
        const st = String(t.status).toUpperCase();
        if (statusFilter === "VALID") matchesStatus = ["VALID", "ACTIVE"].includes(st);
        else if (statusFilter === "USED") matchesStatus = ["USED", "CHECKED_IN"].includes(st);
        else if (statusFilter === "CANCELLED") matchesStatus = ["CANCELLED", "EXPIRED", "INVALID"].includes(st);
      }

      return matchesSearch && matchesStatus;
    });
  }, [tickets, search, statusFilter]);

  // ==========================================
  // CARD CONFIG UNTUK INTERAKSI KLIK
  // ==========================================
  const statCards = [
    { 
      title: "Total E-Tiket", 
      value: stats.total, 
      icon: Ticket, 
      filter: "ALL",
      color: "text-slate-600", 
      bg: "bg-slate-100",
      activeRing: "ring-slate-400"
    },
    { 
      title: "Belum Digunakan", 
      value: stats.valid, 
      icon: CheckCircle2, 
      filter: "VALID",
      color: "text-blue-600", 
      bg: "bg-blue-50",
      activeRing: "ring-blue-500" 
    },
    { 
      title: "Sudah Digunakan", 
      value: stats.used, 
      icon: ScanLine, 
      filter: "USED",
      color: "text-emerald-600", 
      bg: "bg-emerald-50",
      activeRing: "ring-emerald-500" 
    },
    { 
      title: "Dibatalkan", 
      value: stats.cancelled, 
      icon: XCircle, 
      filter: "CANCELLED",
      color: "text-rose-600", 
      bg: "bg-rose-50",
      activeRing: "ring-rose-500" 
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F8FC] px-4 py-6 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-7 pb-10">
        
        {/* HEADER */}
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-blue-600">
              <span>Administration</span>
              <ChevronRight size={14} />
              <span className="text-slate-400">E-Tiket</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Manajemen E-Tiket
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Pantau seluruh tiket yang telah terbit, status penggunaan, dan riwayat scan masuk konser.
            </p>
          </div>

          <button
            onClick={() => fetchTickets(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Memuat..." : "Perbarui Data"}
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle size={20} className="shrink-0" />
            <p className="flex-1 font-semibold">{error}</p>
            <button onClick={() => setError("")} className="hover:underline">Tutup</button>
          </div>
        )}

        {/* 4 STAT CARDS (KLIK UNTUK FILTER) */}
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            const isActive = statusFilter === card.filter;
            
            return (
              <button
                key={card.title}
                onClick={() => setStatusFilter(card.filter)}
                className={`group relative flex flex-col rounded-2xl border bg-white p-5 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                  isActive ? `border-transparent ring-2 ring-offset-2 ${card.activeRing}` : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <p className="text-xs sm:text-sm font-medium text-slate-500">{card.title}</p>
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl transition-transform group-hover:scale-110 ${card.bg} ${card.color}`}>
                    <Icon size={20} />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-black text-slate-900">
                  {loading ? "..." : card.value}
                </p>
                {isActive && (
                  <span className="absolute right-4 bottom-4 text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                    Aktif
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TABEL E-TIKET */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* FILTER BAR */}
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Daftar E-Tiket</h2>
              <p className="text-sm text-slate-500">{filteredTickets.length} data ditampilkan</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari kode, nama, konser, EO..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none transition-all focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 sm:w-64"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-4 text-sm font-medium text-slate-600 outline-none transition-all focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
              >
                <option value="ALL">Semua Status</option>
                <option value="VALID">Valid (Belum Dipakai)</option>
                <option value="USED">Sudah Digunakan</option>
                <option value="CANCELLED">Dibatalkan</option>
              </select>
            </div>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex min-h-64 flex-col items-center justify-center gap-3">
                <LoaderCircle size={30} className="animate-spin text-blue-500" />
                <p className="text-sm text-slate-400">Memuat data E-Tiket...</p>
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
                <Ticket size={30} className="mb-3 text-slate-400" />
                <h3 className="font-semibold text-slate-900">Tidak Ada E-Tiket</h3>
                <p className="mt-2 text-sm text-slate-500">Belum ada tiket yang sesuai dengan pencarian atau filter.</p>
              </div>
            ) : (
              <table className="w-full min-w-[1000px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Kode E-Tiket</th>
                    <th className="px-5 py-4 font-semibold">Pembeli</th>
                    <th className="px-5 py-4 font-semibold">Konser & Kategori</th>
                    <th className="px-5 py-4 font-semibold">EO Penyelenggara</th>
                    <th className="px-5 py-4 font-semibold">Tgl Pembelian</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTickets.map((t) => (
                    <tr key={t.id} className="transition-colors hover:bg-blue-50/40">
                      <td className="px-5 py-4 font-mono font-bold text-blue-700">
                        {t.ticket_code}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">{t.customer_name}</p>
                        <p className="text-xs text-slate-500">{t.booking_code}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800 truncate max-w-[200px]">{t.concert_title}</p>
                        <p className="text-xs text-slate-500">{t.category_name}</p>
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-700">
                        {t.organizer_name}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">
                        {formatTanggal(t.created_at)}
                      </td>
                      <td className="px-5 py-4">
                        {getStatusBadge(t.status)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedTicket(t)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-blue-300 hover:bg-blue-600 hover:text-white"
                        >
                          <QrCode size={14} /> Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          
          <div className="border-t border-slate-100 bg-slate-50 px-5 py-4 text-xs text-slate-500">
            Menampilkan {filteredTickets.length} dari {tickets.length} tiket.
          </div>
        </div>
      </div>

      {/* MODAL DETAIL */}
      <TicketDetailModal ticket={selectedTicket} onClose={() => setSelectedTicket(null)} />
    </div>
  );
}