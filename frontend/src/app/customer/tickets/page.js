
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  MapPin,
  Music4,
  Ticket,
  ArrowRight,
  LoaderCircle,
  AlertTriangle,
  ShieldCheck,
  Clock,
  Armchair,
  ChevronRight,
  QrCode,
  Layers3,
} from "lucide-react";

import { customerApi, API_BASE } from "@/lib/api";

const SERVER_URL = API_BASE.replace(/\/api\/?$/, "");

const getImageUrl = (path) => {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${SERVER_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

const getPoster = (ticket) => {
  const rawPath =
    ticket.poster_url ||
    ticket.poster ||
    ticket.concert_poster ||
    ticket.event_poster ||
    ticket.image ||
    ticket.image_url ||
    ticket.banner ||
    ticket.banner_url ||
    ticket.event?.poster_url ||
    ticket.event?.poster ||
    ticket.event?.image ||
    ticket.event?.image_url ||
    ticket.concert?.poster_url ||
    ticket.concert?.poster ||
    ticket.concert?.image ||
    ticket.concert?.image_url ||
    null;

  return getImageUrl(rawPath);
};

const formatDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "-";
  return String(value).slice(0, 5);
};

const getTicketStatus = (status) => {
  const value = String(status || "VALID").toUpperCase();

  if (value === "CHECKED_IN" || value === "USED") return "SUDAH DIGUNAKAN";
  if (value === "CANCELLED") return "DIBATALKAN";
  if (value === "EXPIRED") return "KEDALUWARSA";

  return "VALID";
};

const getStatusClass = (status) => {
  const value = String(status || "").toUpperCase();

  if (value === "VALID" || value === "ACTIVE") {
    return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
  }

  if (value === "CHECKED_IN" || value === "USED") {
    return "border-white/10 bg-white/10 text-white/60";
  }

  if (value === "CANCELLED" || value === "EXPIRED") {
    return "border-rose-400/20 bg-rose-400/10 text-rose-300";
  }

  return "border-purple-300/20 bg-purple-300/10 text-purple-200";
};

// Mendapatkan data array tiket dari respons API
const extractTickets = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.tickets)) return response.data.tickets;
  if (Array.isArray(response?.tickets)) return response.tickets;
  return [];
};

// Mengelompokkan tiket berdasarkan pesanan
const groupTicketsByOrder = (tickets) => {
  const groups = new Map();

  tickets.forEach((ticket, index) => {
    const orderId =
      ticket.order_id ??
      ticket.order?.id ??
      ticket.booking_id ??
      null;

    // Jika order_id tidak tersedia, jangan gabungkan tiket secara sembarangan.
    const groupKey = orderId != null
      ? `order-${orderId}`
      : `ticket-${ticket.id || ticket.ticket_id || index}`;

    if (!groups.has(groupKey)) {
      groups.set(groupKey, {
        key: groupKey,
        orderId,
        tickets: [],
      });
    }

    groups.get(groupKey).tickets.push(ticket);
  });

  return Array.from(groups.values());
};

export default function CustomerTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadTickets = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await customerApi.getTickets();
        const ticketData = extractTickets(response);

        if (active) setTickets(ticketData);
      } catch (err) {
        if (active) {
          setError(err.message || "Gagal mengambil data E-Ticket.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadTickets();

    return () => {
      active = false;
    };
  }, []);

  const orderGroups = useMemo(
    () => groupTicketsByOrder(tickets),
    [tickets]
  );

  return (
    <main className="min-h-full space-y-7 bg-white pb-12">
      {/* HEADER */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#9875B4]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#8246AF]" />
            Your Collection
          </div>

          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#241332] sm:text-4xl">
            Tiket Saya
          </h1>

          <p className="mt-2 text-sm text-[#817889]">
            Semua pesanan dan tiket konser yang sudah kamu miliki.
          </p>
        </div>

        {!loading && !error && orderGroups.length > 0 && (
          <div className="flex items-center gap-3 rounded-2xl border border-[#EAE3F0] bg-white px-5 py-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#241332]">
              <Ticket className="h-5 w-5 text-white" />
            </div>

            <div>
              <p className="text-xl font-extrabold text-[#241332]">
                {orderGroups.length}
              </p>
              <p className="text-[10px] font-semibold text-[#92899B]">
                Total Pesanan
              </p>
            </div>
          </div>
        )}
      </section>

      {!loading && !error && tickets.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE7F0] pb-3">
          <p className="text-sm font-bold text-[#352642]">
            Koleksi E-Ticket
          </p>
          <p className="text-xs text-[#92899B]">
            {orderGroups.length} pesanan · {tickets.length} tiket
          </p>
        </div>
      )}

      {/* LOADING */}
      {loading && (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-[#EEE8F3] bg-white">
          <LoaderCircle className="h-9 w-9 animate-spin text-[#8246AF]" />
          <p className="mt-4 text-sm font-semibold text-[#51465C]">
            Menyiapkan E-Ticket...
          </p>
          <p className="mt-1 text-xs text-[#9A91A2]">
            Mohon tunggu sebentar.
          </p>
        </div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-white p-5">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-500" />
          <div>
            <p className="font-bold text-[#352642]">
              Tiket gagal dimuat
            </p>
            <p className="mt-1 text-sm text-rose-600">{error}</p>
          </div>
        </div>
      )}

      {/* EMPTY */}
      {!loading && !error && tickets.length === 0 && (
        <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-[#ECE6F0] bg-white px-6 py-12 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#F4EEF8]">
            <Ticket className="h-9 w-9 text-[#8246AF]" />
          </div>

          <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.2em] text-[#9875B4]">
            Ticket Collection
          </p>

          <h2 className="mt-2 text-2xl font-extrabold text-[#241332]">
            Belum ada tiket
          </h2>

          <p className="mt-2 max-w-sm text-sm leading-6 text-[#8B8293]">
            Setelah pembayaran berhasil, E-Ticket kamu akan tersimpan
            dan bisa dilihat melalui halaman ini.
          </p>

          <Link
            href="/customer/events"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#8246AF] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#6E3997]"
          >
            Cari Konser
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* SATU KARTU UNTUK SATU PESANAN */}
      {!loading && !error && orderGroups.length > 0 && (
        <div className="space-y-6">
          {orderGroups.map((group, index) => {
            const firstTicket = group.tickets[0];
            const poster = getPoster(firstTicket);
            const ticketId =
              firstTicket.id || firstTicket.ticket_id;

            const eventTitle =
              firstTicket.concert_title ||
              firstTicket.title ||
              "Konser";

            const artist = firstTicket.artist || "Live Performance";
            const ticketCount = group.tickets.length;

            const targetUrl = ticketId
              ? `/customer/tickets/${ticketId}`
              : null;

            const validCount = group.tickets.filter((ticket) => {
              const status = String(ticket.status || "").toUpperCase();
              return status === "VALID" || status === "ACTIVE";
            }).length;

            return (
              <article
                key={group.key}
                className="overflow-hidden rounded-[22px] border border-[#38244B] bg-[#241332] shadow-[0_8px_25px_rgba(36,19,50,0.10)] transition hover:shadow-[0_14px_35px_rgba(36,19,50,0.16)]"
              >
                {/* POSTER */}
                <div className="relative h-[220px] overflow-hidden sm:h-[270px]">
                  {poster ? (
                    <img
                      src={poster}
                      alt={eventTitle}
                      className="h-full w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#35204D] to-[#241332]">
                      <div className="text-center">
                        <Music4 className="mx-auto h-12 w-12 text-white/30" />
                        <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-white/40">
                          TicketTixora
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#170C24] via-[#170C24]/25 to-transparent" />

                  <div className="absolute left-5 right-5 top-5 flex items-center justify-between sm:left-7 sm:right-7">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#241332]/60 px-3 py-2 backdrop-blur">
                      <Ticket className="h-3.5 w-3.5 text-[#D7B6F0]" />
                      <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-white">
                        Tixora Pass
                      </span>
                    </div>

                    <span className="text-xs font-bold text-white/70">
                      PESANAN #{String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-7">
                    <span className="inline-flex rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold text-emerald-300">
                      {validCount} TIKET AKTIF
                    </span>

                    <h2 className="mt-3 text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                      {eventTitle}
                    </h2>

                    <p className="mt-1.5 flex items-center gap-2 text-sm font-medium text-white/70">
                      <Music4 className="h-4 w-4 text-[#C49AE4]" />
                      {artist}
                    </p>
                  </div>
                </div>

                {/* RINGKASAN PESANAN */}
                <div className="px-5 pb-5 sm:px-7 sm:pb-6">
                  <div className="relative flex items-center">
                    <div className="-ml-8 h-5 w-5 shrink-0 rounded-full bg-white" />
                    <div className="flex-1 border-t border-dashed border-white/20" />
                    <div className="-mr-8 h-5 w-5 shrink-0 rounded-full bg-white" />
                  </div>

                  <div className="grid grid-cols-2 gap-x-5 gap-y-5 pt-6 sm:grid-cols-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#A894BC]">
                        Tanggal
                      </p>
                      <div className="mt-2 flex items-start gap-2">
                        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#C49AE4]" />
                        <p className="text-sm font-semibold leading-5 text-white">
                          {formatDate(firstTicket.event_date)}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#A894BC]">
                        Waktu
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <Clock className="h-4 w-4 shrink-0 text-[#C49AE4]" />
                        <p className="text-sm font-semibold text-white">
                          {formatTime(firstTicket.event_time)}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#A894BC]">
                        Kategori
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <Armchair className="h-4 w-4 shrink-0 text-[#C49AE4]" />
                        <p className="text-sm font-semibold text-white">
                          {firstTicket.category_name || "Reguler"}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#A894BC]">
                        Jumlah Tiket
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <Layers3 className="h-4 w-4 shrink-0 text-[#C49AE4]" />
                        <p className="text-sm font-semibold text-white">
                          {ticketCount} tiket
                        </p>
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#A894BC]">
                        Venue
                      </p>
                      <div className="mt-2 flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C49AE4]" />
                        <p className="text-sm font-semibold leading-5 text-white">
                          {firstTicket.venue || "-"}
                          {firstTicket.location
                            ? `, ${firstTicket.location}`
                            : ""}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs text-white/45">
                        Satu pesanan berisi {ticketCount} tiket.
                      </p>
                      <p className="mt-1 text-xs font-semibold text-white/75">
                        Buka detail untuk melihat QR masing-masing tiket.
                      </p>
                    </div>

                    {targetUrl ? (
                      <Link
                        href={targetUrl}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A875D4] px-5 py-3 text-sm font-bold text-[#241332] transition hover:bg-[#C49AE4]"
                      >
                        <QrCode className="h-4 w-4" />
                        Lihat Detail E-Ticket
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    ) : (
                      <span className="text-xs text-rose-300">
                        ID tiket tidak tersedia
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}