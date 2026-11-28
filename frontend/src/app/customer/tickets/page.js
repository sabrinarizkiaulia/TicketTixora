
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  MapPin,
  Music4,
  Ticket,
  ArrowRight,
  LoaderCircle,
  SearchX,
  AlertTriangle,
  ShieldCheck,
  Clock,
  Armchair,
  ChevronRight,
} from "lucide-react";

import { customerApi } from "@/lib/api";
const formatDate = (value) => {
  if (!value) return "-";

  return new Date(value).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

// Mengambil poster dari berbagai kemungkinan struktur response backend
const getPoster = (ticket) => {
  return (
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
    ticket.event?.banner ||
    ticket.event?.banner_url ||
    ticket.events?.poster_url ||
    ticket.events?.poster ||
    ticket.events?.image ||
    ticket.events?.image_url ||
    ticket.events?.banner ||
    ticket.concert?.poster_url ||
    ticket.concert?.poster ||
    ticket.concert?.image ||
    ticket.concert?.image_url ||
    null
  );
};

const statusStyle = (status) => {
  const value = String(status || "").toUpperCase();

  if (value === "VALID" || value === "ACTIVE")
    return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";

  if (value === "USED")
    return "bg-white/5 text-white/50 border-white/10";

  if (value === "CANCELLED" || value === "EXPIRED")
    return "bg-rose-500/10 text-rose-400 border-rose-500/20";

  return "bg-purple-500/10 text-purple-300 border-purple-500/20";
};

const statusDot = (status) => {
  const value = String(status || "").toUpperCase();

  if (value === "VALID" || value === "ACTIVE") return "bg-emerald-400";
  if (value === "USED") return "bg-slate-400";
  if (value === "CANCELLED" || value === "EXPIRED") return "bg-rose-400";

  return "bg-purple-400";
};

export default function CustomerTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadTickets = async () => {
      try {
        const response = await customerApi.getTickets();
        setTickets(response?.data || []);
      } catch (err) {
        setError(err.message || "Gagal mengambil data e-tiket.");
      } finally {
        setLoading(false);
      }
    };

    loadTickets();
  }, []);

  return (
    <div className="min-h-full space-y-7 pb-10">
      {/* HEADER */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] text-[#8C72A4] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7136A5]" />
            Your Collection
          </div>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#241332]">
            Tiket Saya
          </h1>

          <p className="mt-2 text-sm text-[#8A8492]">
            Semua akses konser yang sudah kamu miliki.
          </p>
        </div>

        {!loading && !error && tickets.length > 0 && (
          <div className="flex items-center gap-3 rounded-xl border border-[#E9E1F2] bg-white px-4 py-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#241332]">
              <Ticket className="h-4 w-4 text-white" />
            </div>

            <div>
              <p className="text-lg font-bold text-[#241332]">
                {tickets.length}
              </p>
              <p className="text-[10px] font-medium text-[#93899D]">
                Total E-Tiket
              </p>
            </div>
          </div>
        )}
      </div>

      {/* SECTION HEADER */}
      {!loading && !error && tickets.length > 0 && (
        <div className="flex items-center justify-between border-b border-[#EAE5EF] pb-3">
          <p className="text-sm font-semibold text-[#3B3049]">
            Koleksi tiket
          </p>

          <p className="text-xs text-[#9A92A2]">
            {tickets.length} tiket terdaftar
          </p>
        </div>
      )}

      {/* LOADING */}
      {loading && (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl bg-[#241332]">
          <LoaderCircle className="h-8 w-8 animate-spin text-[#C69BE5]" />

          <p className="mt-4 text-sm font-medium text-white/80">
            Menyiapkan tiket kamu...
          </p>

          <p className="mt-1 text-xs text-white/40">
            Tunggu sebentar, ya.
          </p>
        </div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-white p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50">
            <AlertTriangle className="h-5 w-5 text-rose-500" />
          </div>

          <div>
            <p className="font-semibold text-[#35263D]">
              Tiket gagal dimuat
            </p>
            <p className="mt-1 text-sm text-rose-600">{error}</p>
          </div>
        </div>
      )}

      {/* EMPTY STATE */}
      {!loading && !error && tickets.length === 0 && (
        <div className="overflow-hidden rounded-2xl bg-[#241332]">
          <div className="relative flex min-h-[380px] flex-col items-center justify-center overflow-hidden px-6 py-12 text-center">
            <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-purple-500/20 blur-3xl" />
            <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-violet-400/10 blur-3xl" />

            <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
              <Ticket className="h-9 w-9 text-[#C9A5E4]" />
            </div>

            <p className="relative mt-6 text-[10px] font-bold tracking-[0.2em] text-[#C9A5E4] uppercase">
              Ticket Collection
            </p>

            <h2 className="relative mt-2 text-2xl font-bold text-white">
              Belum ada tiket di sini
            </h2>

            <p className="relative mt-2 max-w-sm text-sm leading-6 text-white/55">
              Setelah pembelian konser berhasil, tiket digital kamu akan
              tersimpan dan bisa diakses melalui halaman ini.
            </p>

            <Link
              href="/customer/events"
              className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-[#A875D4] px-5 py-3 text-sm font-semibold text-[#241332] transition hover:bg-[#C49AE4]"
            >
              Temukan Konser
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {/* TICKET COLLECTION */}
      {!loading && !error && tickets.length > 0 && (
        <div className="space-y-7">
          {tickets.map((ticket, index) => {
            const poster = getPoster(ticket);

            return (
              <div
                key={ticket.id}
                className="overflow-hidden rounded-[22px] border border-[#38244B] bg-[#241332] shadow-md shadow-[#241332]/10 transition duration-300 hover:shadow-xl hover:shadow-[#241332]/15"
              >
                {/* POSTER COVER */}
                <div className="relative h-[270px] overflow-hidden sm:h-[330px]">
                  {poster ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={poster}
                      alt={ticket.concert_title || "Poster Konser"}
                      className="h-full w-full object-cover transition duration-700 hover:scale-[1.02]"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#35204D] via-[#543275] to-[#241332]">
                      <div className="text-center">
                        <Music4 className="mx-auto h-12 w-12 text-white/30" />
                        <p className="mt-3 text-xs tracking-[0.2em] text-white/40 uppercase">
                          TicketTixora
                        </p>
                      </div>
                    </div>
                  )}

                  {/* COVER OVERLAY */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#170C24] via-[#170C24]/25 to-transparent" />

                  {/* TOP LABEL */}
                  <div className="absolute left-5 right-5 top-5 flex items-center justify-between sm:left-7 sm:right-7">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#241332]/50 px-3 py-1.5 backdrop-blur-md">
                      <Ticket className="h-3.5 w-3.5 text-[#D7B6F0]" />

                      <span className="text-[10px] font-bold tracking-[0.15em] text-white uppercase">
                        Tixora Pass
                      </span>
                    </div>

                    <span className="text-xs font-semibold text-white/70">
                      #{String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  {/* CONCERT INFO */}
                  <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-7">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyle(
                          ticket.status
                        )}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${statusDot(
                            ticket.status
                          )}`}
                        />
                        {ticket.status || "VALID"}
                      </span>

                      <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-white/70">
                        Official Ticket
                      </span>
                    </div>

                    <h2 className="mt-3 max-w-3xl text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
                      {ticket.concert_title || "Konser"}
                    </h2>

                    <p className="mt-1.5 flex items-center gap-2 text-sm font-medium text-white/70">
                      <Music4 className="h-4 w-4 text-[#C49AE4]" />
                      {ticket.artist || "Live Performance"}
                    </p>
                  </div>
                </div>

                {/* TICKET BODY */}
                <div className="px-5 pb-5 sm:px-7 sm:pb-7">
                  {/* PERFORATED DIVIDER */}
                  <div className="relative flex items-center">
                    <div className="-ml-8 h-5 w-5 shrink-0 rounded-full bg-[#F7F6FA]" />
                    <div className="flex-1 border-t border-dashed border-white/20" />
                    <div className="-mr-8 h-5 w-5 shrink-0 rounded-full bg-[#F7F6FA]" />
                  </div>

                  {/* INFO SECTION */}
                  <div className="grid grid-cols-2 gap-x-5 gap-y-6 pt-6 sm:grid-cols-4">
                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.13em] text-[#A894BC] uppercase">
                        Tanggal
                      </p>

                      <div className="mt-2 flex items-start gap-2">
                        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#C49AE4]" />

                        <p className="text-sm font-semibold leading-5 text-white">
                          {formatDate(ticket.event_date)}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.13em] text-[#A894BC] uppercase">
                        Waktu
                      </p>

                      <div className="mt-2 flex items-center gap-2">
                        <Clock className="h-4 w-4 shrink-0 text-[#C49AE4]" />

                        <p className="text-sm font-semibold text-white">
                          {ticket.event_time || "19.00 WIB"}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.13em] text-[#A894BC] uppercase">
                        Kategori
                      </p>

                      <div className="mt-2 flex items-center gap-2">
                        <Armchair className="h-4 w-4 shrink-0 text-[#C49AE4]" />

                        <p className="text-sm font-semibold text-white">
                          {ticket.category_name || "Reguler"}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.13em] text-[#A894BC] uppercase">
                        Pemegang
                      </p>

                      <div className="mt-2 flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 shrink-0 text-[#C49AE4]" />

                        <p className="truncate text-sm font-semibold text-white">
                          {ticket.holder_name || "Kamu"}
                        </p>
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-4">
                      <p className="text-[10px] font-semibold tracking-[0.13em] text-[#A894BC] uppercase">
                        Venue
                      </p>

                      <div className="mt-2 flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C49AE4]" />

                        <p className="text-sm font-semibold leading-5 text-white">
                          {ticket.venue || "-"}
                          {ticket.location ? `, ${ticket.location}` : ""}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* TICKET IDENTIFICATION - TANPA BARCODE */}
                  <div className="mt-6 rounded-xl border border-white/10 bg-[#1B1028] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[10px] font-bold tracking-[0.18em] text-[#A894BC] uppercase">
                        Ticket Number
                      </p>

                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    </div>

                    <p className="mt-2 break-all font-mono text-base font-bold tracking-wider text-white sm:text-lg">
                      {ticket.ticket_code}
                    </p>

                    <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Ticket terdaftar
                    </p>
                  </div>

                  {/* FOOTER */}
                  <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs leading-5 text-white/40">
                      QR tiket dapat dilihat melalui detail pesanan.
                    </p>

                    <Link
                      href={`/customer/orders/${ticket.order_id || ticket.order?.id || ticket.id}`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A875D4] px-5 py-3 text-sm font-bold text-[#241332] transition hover:bg-[#C49AE4]"
                    >
                      Detail Pesanan
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
