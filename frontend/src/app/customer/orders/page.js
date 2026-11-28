"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { customerApi } from "@/lib/api";
import {
  RefreshCw,
  CalendarDays,
  MapPin,
  ChevronRight,
  CheckCircle2,
  Clock,
  XCircle,
  CreditCard,
  Ticket,
  History,
  Receipt,
  Sparkles,
  Wallet,
  ArrowUpRight,
  Archive,
} from "lucide-react";

/* ---------- HELPERS (fungsi tetap) ---------- */
const formatRupiah = (value) =>
  Number(value || 0).toLocaleString("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  });

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatShortDate = (value) => {
  if (!value) return { day: "-", month: "-", year: "-" };
  const date = new Date(value);
  if (isNaN(date.getTime())) return { day: "-", month: "-", year: "-" };
  return {
    day: date.toLocaleDateString("id-ID", { day: "2-digit" }),
    month: date.toLocaleDateString("id-ID", { month: "short" }),
    year: date.toLocaleDateString("id-ID", { year: "numeric" }),
  };
};

const STATUS_FILTERS = [
  { key: "ALL", label: "Semua" },
  { key: "PENDING", label: "Menunggu" },
  { key: "PAID", label: "Lunas" },
  { key: "CANCELLED", label: "Dibatalkan" },
];

const STATUS_META = {
  PAID: {
    label: "Lunas",
    dot: "bg-emerald-400",
    text: "text-emerald-300",
    border: "border-emerald-400/25",
    soft: "bg-emerald-400/[0.08]",
    icon: CheckCircle2,
    ring: "ring-emerald-400/20",
  },
  PENDING: {
    label: "Menunggu",
    dot: "bg-amber-400",
    text: "text-amber-300",
    border: "border-amber-400/25",
    soft: "bg-amber-400/[0.08]",
    icon: Clock,
    ring: "ring-amber-400/20",
  },
  CANCELLED: {
    label: "Dibatalkan",
    dot: "bg-rose-400",
    text: "text-rose-300",
    border: "border-rose-400/25",
    soft: "bg-rose-400/[0.08]",
    icon: XCircle,
    ring: "ring-rose-400/20",
  },
  EXPIRED: {
    label: "Kedaluwarsa",
    dot: "bg-rose-400",
    text: "text-rose-300",
    border: "border-rose-400/25",
    soft: "bg-rose-400/[0.08]",
    icon: XCircle,
    ring: "ring-rose-400/20",
  },
};

function getMeta(status) {
  const key = String(status || "").toUpperCase();
  return STATUS_META[key] || STATUS_META.EXPIRED;
}

/* ---------- HELPER TAMPILAN (tidak memengaruhi data) ---------- */
// Angka naik perlahan dari 0 saat statistik muncul
function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduce) {
      setValue(target);
      return;
    }

    let frame;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

/* ---------- SUB COMPONENTS ---------- */
function StatusPill({ status }) {
  const meta = getMeta(status);
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.border} ${meta.soft} ${meta.text}`}
    >
      <Icon size={12} />
      {meta.label}
    </span>
  );
}

function StatCard({ label, value, icon: Icon, tone, chip }) {
  const shown = useCountUp(value);
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#C5A56B]/30 hover:bg-white/[0.045]">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-gray-400">{label}</span>
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-lg ${chip} ${tone}`}
        >
          <Icon size={15} />
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tabular-nums text-white">{shown}</p>
    </div>
  );
}

function MoneyStrip({ amount }) {
  const shown = useCountUp(amount, 1100);
  return (
    <div className="shine-strip relative overflow-hidden rounded-2xl border border-[#C5A56B]/25 bg-gradient-to-r from-[#C5A56B]/[0.12] via-[#C5A56B]/[0.05] to-transparent px-5 py-4">
      <div className="relative flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-b from-[#DDBC78] to-[#C29B4F] text-[#21182b] shadow-lg shadow-[#C5A56B]/20">
            <Wallet size={19} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D8BC80]/80">
              Total pembayaran berhasil
            </p>
            <p className="mt-0.5 text-xl font-bold tabular-nums text-white sm:text-2xl">
              {formatRupiah(shown)}
            </p>
          </div>
        </div>
        <ArrowUpRight size={20} className="hidden text-[#C5A56B]/60 sm:block" />
      </div>
    </div>
  );
}

// Barcode dekoratif dari id pesanan (hanya hiasan e-tiket)
function Barcode({ seed }) {
  const bars = Array.from({ length: 28 }, (_, i) => {
    const n = (Number(seed) || 7) * (i + 3) * 2654435761;
    return 1 + (Math.abs(n >> 3) % 4);
  });
  return (
    <div className="flex h-7 items-stretch gap-[2px] opacity-40">
      {bars.map((w, i) => (
        <span
          key={i}
          className="rounded-[1px] bg-[#D8BC80]"
          style={{ width: `${w}px` }}
        />
      ))}
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="relative flex gap-4 sm:gap-6">
      <div className="hidden shrink-0 flex-col items-center sm:flex">
        <div className="skeleton h-12 w-12 rounded-2xl" />
        <div className="mt-2 h-full w-px bg-white/[0.05]" />
      </div>
      <div className="flex-1 overflow-hidden rounded-2xl border border-white/[0.06] bg-[#21182b]">
        <div className="space-y-3 p-5">
          <div className="flex gap-2">
            <div className="skeleton h-6 w-28 rounded-lg" />
            <div className="skeleton h-6 w-20 rounded-full" />
          </div>
          <div className="skeleton h-6 w-2/3 rounded" />
          <div className="skeleton h-4 w-1/3 rounded" />
          <div className="flex gap-4 pt-2">
            <div className="skeleton h-4 w-32 rounded" />
            <div className="skeleton h-4 w-40 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- PAGE ---------- */
export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await customerApi.getOrders();
      const list =
        response?.data ||
        response?.orders ||
        (Array.isArray(response) ? response : []);
      setOrders(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || "Gagal mengambil data pesanan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const counts = useMemo(() => {
    return orders.reduce(
      (acc, order) => {
        const status = String(order.status || "").toUpperCase();
        acc.ALL += 1;
        if (status === "PAID") acc.PAID += 1;
        else if (status === "PENDING") acc.PENDING += 1;
        else acc.CANCELLED += 1;
        return acc;
      },
      { ALL: 0, PENDING: 0, PAID: 0, CANCELLED: 0 }
    );
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (activeFilter === "ALL") return orders;
    return orders.filter(
      (order) => String(order.status || "").toUpperCase() === activeFilter
    );
  }, [orders, activeFilter]);

  const totalTransaction = useMemo(() => {
    return orders
      .filter((order) => String(order.status || "").toUpperCase() === "PAID")
      .reduce((total, order) => total + Number(order.total_amount || 0), 0);
  }, [orders]);

  return (
    <div className="min-h-full pb-12">
      <style jsx global>{`
        @keyframes archiveIn {
          from { opacity: 0; transform: translateY(18px) scale(0.985); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .archive-row { animation: archiveIn 0.6s cubic-bezier(0.16,1,0.3,1) both; }

        @keyframes heroIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .hero-in { animation: heroIn 0.7s cubic-bezier(0.16,1,0.3,1) both; }

        @keyframes drift {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(-22px, 16px); }
        }
        .glow-drift { animation: drift 10s ease-in-out infinite; }

        /* kilau emas melintas di kartu total pembayaran */
        @keyframes sweep {
          0%, 60% { transform: translateX(-120%); }
          100% { transform: translateX(120%); }
        }
        .shine-strip::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(105deg, transparent 40%, rgba(255,236,190,0.12) 50%, transparent 60%);
          animation: sweep 4.5s ease-in-out infinite;
          pointer-events: none;
        }

        /* node timeline pesanan menunggu */
        @keyframes ping {
          0% { transform: scale(1); opacity: 0.6; }
          80%, 100% { transform: scale(1.7); opacity: 0; }
        }
        .node-ping::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 1rem;
          border: 1px solid rgba(251,191,36,0.6);
          animation: ping 2s ease-out infinite;
        }

        /* kartu tiket */
        .ticket-card {
          transition: transform 0.35s cubic-bezier(0.22,1,0.36,1), border-color 0.3s ease, box-shadow 0.35s ease;
        }
        .ticket-card:hover {
          transform: translateY(-4px);
          border-color: rgba(197,165,107,0.45);
          box-shadow: 0 22px 40px -22px rgba(0,0,0,0.7), 0 0 0 1px rgba(197,165,107,0.2), 0 0 40px -12px rgba(197,165,107,0.25);
        }
        .ticket-card::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(105deg, transparent 35%, rgba(255,236,190,0.07) 50%, transparent 65%);
          transform: translateX(-120%);
          transition: transform 0.9s ease;
          pointer-events: none;
        }
        .ticket-card:hover::after { transform: translateX(120%); }

        .skeleton {
          position: relative;
          overflow: hidden;
          background: rgba(255,255,255,0.05);
        }
        .skeleton::after {
          content: "";
          position: absolute;
          inset: 0;
          transform: translateX(-100%);
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.07), transparent);
          animation: shimmer 1.4s infinite;
        }
        @keyframes shimmer { 100% { transform: translateX(100%); } }

        @media (prefers-reduced-motion: reduce) {
          .archive-row, .hero-in, .glow-drift, .shine-strip::after,
          .node-ping::before, .skeleton::after { animation: none !important; }
          .ticket-card, .ticket-card:hover { transform: none !important; transition: none !important; }
        }
      `}</style>

      {/* HERO HEADER */}
      <header className="hero-in relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#2A1F36] via-[#1E1527] to-[#140D1A] p-6 shadow-2xl shadow-black/30 sm:p-8">
        <div className="glow-drift pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-[#C5A56B]/[0.10] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/4 h-52 w-52 rounded-full bg-[#7541A6]/[0.10] blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />

        <div className="relative flex flex-col gap-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#C5A56B]/25 bg-[#C5A56B]/[0.08] px-3 py-1">
                <Archive size={13} className="text-[#D8BC80]" />
                <span className="text-[10px] font-bold tracking-[0.18em] text-[#D8BC80]">
                  ARSIP TRANSAKSI
                </span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Riwayat Pesanan
              </h1>
              <p className="mt-2.5 max-w-lg text-sm leading-6 text-gray-400">
                Semua pesanan tersimpan di sini. Pantau status pembayaran dan
                akses e-tiket konsermu kapan saja.
              </p>
            </div>

            <button
              onClick={loadOrders}
              disabled={loading}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 text-sm font-medium text-gray-300 transition hover:border-[#C5A56B]/50 hover:bg-white/[0.07] hover:text-[#D8BC80] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          {/* QUICK STATS */}
          {!loading && !error && orders.length > 0 && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard label="Total transaksi" value={counts.ALL} icon={Receipt} tone="text-[#D8BC80]" chip="bg-[#C5A56B]/10" />
              <StatCard label="Lunas" value={counts.PAID} icon={CheckCircle2} tone="text-emerald-400" chip="bg-emerald-400/10" />
              <StatCard label="Menunggu" value={counts.PENDING} icon={Clock} tone="text-amber-400" chip="bg-amber-400/10" />
              <StatCard label="Dibatalkan" value={counts.CANCELLED} icon={XCircle} tone="text-rose-400" chip="bg-rose-400/10" />
            </div>
          )}

          {/* TOTAL SPENT STRIP */}
          {!loading && !error && orders.length > 0 && (
            <MoneyStrip amount={totalTransaction} />
          )}
        </div>
      </header>

      {/* FILTER BAR */}
      {!loading && !error && orders.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 overflow-x-auto rounded-2xl border border-white/[0.07] bg-[#1A1222] p-1">
            {STATUS_FILTERS.map((filter) => {
              const active = activeFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  onClick={() => setActiveFilter(filter.key)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-300 ${
                    active
                      ? "bg-gradient-to-b from-[#DDBC78] to-[#C29B4F] text-[#21182b] shadow-md shadow-[#C5A56B]/20"
                      : "text-gray-400 hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {filter.label}
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                      active ? "bg-[#21182b]/15 text-[#21182b]" : "bg-white/[0.06] text-gray-500"
                    }`}
                  >
                    {counts[filter.key] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
          <span className="text-xs text-gray-500">
            {filteredOrders.length} pesanan ditampilkan
          </span>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-400/15 bg-rose-400/[0.05] p-4 sm:p-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-400/10 text-rose-400">
            <XCircle size={17} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-rose-300">Pesanan gagal dimuat</p>
            <p className="mt-1 text-sm text-rose-400/70">{error}</p>
            <button
              onClick={loadOrders}
              className="mt-3 text-xs font-semibold text-rose-300 transition hover:text-white"
            >
              Coba muat ulang
            </button>
          </div>
        </div>
      )}

      {/* CONTENT */}
      <div className="mt-6">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        ) : !error && orders.length === 0 ? (
          <EmptyState />
        ) : !error ? (
          filteredOrders.length === 0 ? (
            <FilterEmpty onReset={() => setActiveFilter("ALL")} />
          ) : (
            <Timeline orders={filteredOrders} />
          )
        ) : null}
      </div>

      {/* FOOTER */}
      {!loading && !error && filteredOrders.length > 0 && (
        <div className="mt-8 flex items-center justify-center gap-2 border-t border-white/[0.05] pt-5 text-xs text-gray-500">
          <Sparkles size={13} className="text-[#C5A56B]" />
          Menampilkan {filteredOrders.length} dari {orders.length} pesanan
        </div>
      )}
    </div>
  );
}

/* ---------- TIMELINE ---------- */
function Timeline({ orders }) {
  return (
    <div className="relative space-y-5">
      {/* vertical line (desktop) */}
      <div className="pointer-events-none absolute left-[23px] top-2 hidden h-[calc(100%-16px)] w-px bg-gradient-to-b from-[#C5A56B]/40 via-white/[0.07] to-transparent sm:block" />

      {orders.map((order, index) => {
        const status = String(order.status || "").toUpperCase();
        const meta = getMeta(status);
        const date = formatShortDate(order.event_date);
        const isPending = status === "PENDING";

        return (
          <article
            key={order.id}
            style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
            className="archive-row relative flex gap-4 sm:gap-6"
          >
            {/* TIMELINE NODE */}
            <div className="hidden shrink-0 flex-col items-center sm:flex">
              <div
                className={`relative flex h-12 w-12 items-center justify-center rounded-2xl border bg-[#1A1222] ${meta.border} ${meta.text} ring-1 ${meta.ring} ${
                  isPending ? "node-ping" : ""
                }`}
              >
                <span className="text-sm font-bold leading-none">{date.day}</span>
              </div>
              <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                {date.month} {date.year}
              </span>
            </div>

            {/* TICKET CARD */}
            <div className="ticket-card group relative min-w-0 flex-1 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#21182b] shadow-lg shadow-black/20">
              {/* accent bar kiri */}
              <div className={`absolute inset-y-0 left-0 w-1 ${meta.dot} opacity-70`} />

              <div className="flex flex-col sm:flex-row">
                {/* INFO */}
                <div className="min-w-0 flex-1 p-4 pl-5 sm:p-6 sm:pl-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.035] px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wide text-gray-300">
                      <Receipt size={11} className="text-[#C5A56B]" />
                      {order.booking_code || `ORD-${order.id}`}
                    </span>
                    <StatusPill status={order.status} />
                    {/* mobile date */}
                    <span className="inline-flex items-center gap-1 text-[10px] text-gray-500 sm:hidden">
                      <CalendarDays size={11} />
                      {formatDate(order.event_date)}
                    </span>
                  </div>

                  <h3 className="mt-3.5 line-clamp-2 text-base font-bold leading-snug text-white transition-colors duration-300 group-hover:text-[#D8BC80] sm:text-xl">
                    {order.concert_title || "Judul Konser"}
                  </h3>
                  <p className="mt-1 text-sm text-gray-400">{order.artist || "-"}</p>

                  <div className="mt-4 flex flex-col gap-2.5 text-xs text-gray-300 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
                    <div className="hidden items-center gap-2 sm:flex">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#C5A56B]/10">
                        <CalendarDays size={13} className="text-[#D8BC80]" />
                      </span>
                      <span>{formatDate(order.event_date)}</span>
                    </div>
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#C5A56B]/10">
                        <MapPin size={13} className="text-[#D8BC80]" />
                      </span>
                      <span className="truncate">{order.venue || order.location || "-"}</span>
                    </div>
                  </div>
                </div>

                {/* PERFORASI TIKET */}
                <div className="mx-4 border-t border-dashed border-white/[0.12] sm:mx-0 sm:my-4 sm:border-l sm:border-t-0" />

                {/* STUB / ACTION PANEL */}
                <div className="flex flex-col justify-between gap-4 bg-gradient-to-b from-transparent to-black/10 p-4 sm:w-[240px] sm:p-6">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-500">
                      Total pembayaran
                    </p>
                    <p className="mt-1 text-xl font-bold text-[#D8BC80]">
                      {formatRupiah(order.total_amount)}
                    </p>
                  </div>

                  {isPending ? (
                    <Link
                      href={`/customer/checkout/payment?order_id=${order.id}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#DDBC78] to-[#C29B4F] px-4 py-2.5 text-xs font-bold text-[#21182b] shadow-md shadow-[#C5A56B]/20 transition hover:from-[#E6C888] hover:to-[#CBA559] active:scale-[0.97]"
                    >
                      <CreditCard size={14} />
                      Bayar sekarang
                    </Link>
                  ) : (
                    <div className="space-y-3">
                      <Link
                        href={`/customer/tickets/${order.id}`}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#C5A56B]/30 bg-[#C5A56B]/[0.08] px-4 py-2.5 text-xs font-bold text-[#D8BC80] transition hover:border-transparent hover:bg-gradient-to-b hover:from-[#DDBC78] hover:to-[#C29B4F] hover:text-[#21182b] active:scale-[0.97]"
                      >
                        Lihat e-tiket
                        <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                      </Link>
                      <div className="hidden sm:block">
                        <Barcode seed={order.id} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/* ---------- EMPTY STATES ---------- */
function EmptyState() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#21182b] to-[#1A1222] px-6 py-20 text-center">
      <div className="glow-drift pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#C5A56B]/[0.07] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-[#C5A56B]/[0.05] blur-3xl" />

      <div className="relative">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-[#C5A56B]/25 bg-gradient-to-br from-[#C5A56B]/[0.12] to-[#C5A56B]/[0.03] text-[#D8BC80]">
          <Ticket size={36} />
        </div>
        <h3 className="mt-5 text-xl font-bold text-white">Belum ada pesanan</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-400">
          Semua tiket konser yang kamu pesan akan tersimpan rapi di halaman ini.
          Yuk mulai cari konser favoritmu.
        </p>
        <Link
          href="/customer/events"
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#DDBC78] to-[#C29B4F] px-5 py-3 text-sm font-bold text-[#21182b] shadow-md shadow-[#C5A56B]/20 transition hover:from-[#E6C888] hover:to-[#CBA559] active:scale-[0.97]"
        >
          Cari konser
          <ChevronRight size={16} />
        </Link>
      </div>
    </div>
  );
}

function FilterEmpty({ onReset }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#21182b] px-6 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] text-gray-500">
        <History size={24} />
      </div>
      <h3 className="mt-4 text-base font-bold text-white">
        Tidak ada pesanan di kategori ini
      </h3>
      <p className="mt-1.5 text-sm text-gray-400">
        Coba pilih filter lain untuk melihat pesananmu.
      </p>
      <button
        onClick={onReset}
        className="mt-4 text-sm font-semibold text-[#D8BC80] transition hover:text-white"
      >
        Tampilkan semua pesanan
      </button>
    </div>
  );
}