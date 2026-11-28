"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  RefreshCw,
  CalendarDays,
  MapPin,
  Music2,
  Eye,
  Pencil,
  Trash2,
  Ticket,
  AlertCircle,
  X,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

const statusOptions = [
  { value: "ALL", label: "Semua" },
  { value: "DRAFT", label: "Draft" },
  { value: "PENDING_REVIEW", label: "Menunggu Review" },
  { value: "PUBLISHED", label: "Dipublikasikan" },
  { value: "CANCELLED", label: "Dibatalkan" },
  { value: "COMPLETED", label: "Selesai" },
];

const statusConfig = {
  DRAFT: {
    label: "Draft",
    style: "bg-[#17111F]/80 text-white ring-1 ring-white/25",
    dot: "bg-slate-300",
  },
  PENDING_REVIEW: {
    label: "Menunggu Review",
    style: "bg-amber-500/90 text-white ring-1 ring-white/25",
    dot: "bg-white",
  },
  PUBLISHED: {
    label: "Aktif",
    style: "bg-emerald-500/90 text-white ring-1 ring-white/25",
    dot: "bg-white",
  },
  CANCELLED: {
    label: "Batal",
    style: "bg-red-500/90 text-white ring-1 ring-white/25",
    dot: "bg-white",
  },
  COMPLETED: {
    label: "Selesai",
    style: "bg-blue-500/90 text-white ring-1 ring-white/25",
    dot: "bg-white",
  },
};

const cartoonImages = [
  "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1604871000636-074fa5117945?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1557672172-298e090bd0f1?q=80&w=600&auto=format&fit=crop",
];

function formatDate(date) {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "-";

  return parsedDate.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function dateParts(date) {
  const parsed = date ? new Date(date) : null;

  if (!parsed || Number.isNaN(parsed.getTime())) return null;

  return {
    day: parsed.toLocaleDateString("id-ID", { day: "2-digit" }),
    month: parsed.toLocaleDateString("id-ID", { month: "short" }),
  };
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function StatusBadge({ status }) {
  const config = statusConfig[status] || {
    label: status || "Unknown",
    style: "bg-slate-500/90 text-white",
    dot: "bg-white",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm backdrop-blur-sm ${config.style}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${config.dot} ${
          status === "PUBLISHED" ? "live-dot" : ""
        }`}
      />
      {config.label}
    </span>
  );
}

const getEventImage = (id, title) => {
  const index = (String(title).length + Number(id || 0)) % cartoonImages.length;
  return cartoonImages[index];
};

export default function EventSayaPage() {
  const router = useRouter();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [deletingId, setDeletingId] = useState(null);
  const [clickedId, setClickedId] = useState(null);

  const getToken = () => {
    return (
      localStorage.getItem("token") ||
      localStorage.getItem("tixora_token")
    );
  };

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
      }

      const response = await fetch(`${API_URL}/concerts/my`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil data event.");
      }

      setEvents(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      console.error("Fetch events error:", err);
      setError(err.message || "Terjadi kesalahan saat mengambil event.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        (event.title || "").toLowerCase().includes(keyword) ||
        (event.artist || "").toLowerCase().includes(keyword) ||
        (event.location || "").toLowerCase().includes(keyword) ||
        (event.venue || "").toLowerCase().includes(keyword);

      const matchesStatus =
        selectedStatus === "ALL" || event.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [events, search, selectedStatus]);

  const statusCounts = useMemo(() => {
    const counts = { ALL: events.length };

    events.forEach((event) => {
      counts[event.status] = (counts[event.status] || 0) + 1;
    });

    return counts;
  }, [events]);

  const handleDelete = async (event) => {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus event "${event.title}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(event.id);
      const token = getToken();

      const response = await fetch(`${API_URL}/concerts/${event.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus event.");
      }

      setEvents((previous) =>
        previous.filter((item) => item.id !== event.id)
      );

      alert("Event berhasil dihapus.");
    } catch (err) {
      console.error("Delete event error:", err);
      alert(err.message || "Terjadi kesalahan saat menghapus event.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleCardClick = (eventId) => {
    setClickedId(eventId);

    setTimeout(() => {
      router.push(`/organizer/events/${eventId}`);
    }, 200);
  };

  return (
    <div className="space-y-6 pb-12">
      <style jsx global>{`
        @keyframes cardIn {
          from {
            opacity: 0;
            transform: translateY(18px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .card-wrapper {
          opacity: 0;
          animation: cardIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        /* ---------- EFEK BAYANGAN EMAS LEBIH BANYAK ---------- */
        .event-card {
          transition:
            transform 0.3s ease,
            box-shadow 0.3s ease,
            border-color 0.3s ease;
          will-change: transform, box-shadow;
          height: 100%;
        }

        .event-card:hover {
          transform: translateY(-6px);
          border-color: #D9B872;
          /* Bayangan emas bertumpuk untuk efek glow tebal */
          box-shadow: 
            0 0 20px rgba(217, 184, 114, 0.4),
            0 0 40px rgba(217, 184, 114, 0.2),
            0 20px 40px -15px rgba(23, 17, 31, 0.6);
          z-index: 10;
        }

        .event-card.card-press {
          transform: scale(0.97) !important;
          transition: transform 0.15s ease !important;
        }

        .poster-shine::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            105deg,
            transparent 35%,
            rgba(255, 236, 190, 0.28) 50%,
            transparent 65%
          );
          transform: translateX(-120%);
          transition: transform 0.8s ease;
          pointer-events: none;
          z-index: 2;
        }

        .event-card:hover .poster-shine::after {
          transform: translateX(120%);
        }

        @keyframes livePulse {
          0% {
            box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.7);
          }
          70% {
            box-shadow: 0 0 0 6px rgba(255, 255, 255, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(255, 255, 255, 0);
          }
        }

        .live-dot {
          animation: livePulse 1.8s ease-out infinite;
        }

        @keyframes shimmer {
          100% {
            transform: translateX(100%);
          }
        }

        .shimmer {
          position: relative;
          overflow: hidden;
          background: #efe7d6;
        }

        .shimmer::after {
          content: "";
          position: absolute;
          inset: 0;
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.6),
            transparent
          );
          animation: shimmer 1.4s infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .card-wrapper,
          .live-dot,
          .shimmer::after {
            animation: none !important;
            opacity: 1 !important;
          }

          .event-card,
          .event-card:hover {
            transform: none !important;
            transition: none !important;
          }
        }
      `}</style>

      {/* HEADER SIMPLE */}
      <section className="space-y-1 px-1 pt-1">
        <h2 className="text-2xl font-bold tracking-tight text-[#17111F] sm:text-[28px]">
          Event Saya
        </h2>
        <p className="text-sm leading-6 text-[#8A7F72]">
          Kelola dan pantau seluruh event yang telah kamu buat.
        </p>
      </section>

      {/* SEARCH & FILTER */}
      <section className="space-y-4 rounded-2xl border border-[#EADFC8] bg-white p-4 shadow-[0_4px_18px_-12px_rgba(23,17,31,0.10)] sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#B3A998]"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari event, artis, atau venue..."
              className="w-full rounded-xl border border-[#E6DCCB] bg-[#FDFBF7] py-3 pl-11 pr-10 text-sm text-[#17111F] outline-none transition placeholder:text-[#B3A998] hover:border-[#D9C9A8] focus:border-[#C29B4F] focus:bg-white focus:ring-4 focus:ring-[#C29B4F]/10"
            />

            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#B3A998] transition hover:text-[#17111F]"
                aria-label="Hapus pencarian"
              >
                <X size={17} />
              </button>
            )}
          </div>

          <button
            onClick={fetchEvents}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D9B872]/60 bg-[#FAF3DF] px-5 py-3 text-sm font-semibold text-[#7F6229] transition hover:bg-[#F5E9C6] disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-hide">
          {statusOptions.map((option) => {
            const active = selectedStatus === option.value;
            const count = statusCounts[option.value] || 0;

            return (
              <button
                key={option.value}
                onClick={() => setSelectedStatus(option.value)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-transparent bg-[#17111F] text-[#E4C887] shadow-sm"
                    : "border-[#E6DCCB] bg-white text-[#6F6578] hover:border-[#D9B872] hover:text-[#17111F]"
                }`}
              >
                {option.label}

                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active
                      ? "bg-[#D9B872]/20 text-[#E4C887]"
                      : "bg-[#F3EBD9] text-[#8A7F72]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-600" />

          <div className="flex-1">
            <p className="text-sm font-bold text-red-700">
              Gagal memuat event
            </p>
            <p className="mt-1 text-sm text-red-600">{error}</p>
          </div>

          <button
            onClick={fetchEvents}
            className="text-sm font-bold text-red-700 hover:underline"
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* EVENT LIST */}
      <section className="space-y-4">
        {!loading && !error && (
          <div className="flex items-center justify-between px-1 text-xs text-[#8A7F72]">
            <p>
              Menampilkan{" "}
              <span className="font-bold text-[#17111F]">
                {filteredEvents.length}
              </span>{" "}
              dari {events.length} event
            </p>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="flex h-[400px] flex-col overflow-hidden rounded-2xl border border-[#EADFC8] bg-white"
              >
                <div className="shimmer h-48 w-full" />

                <div className="flex-1 space-y-3 p-5">
                  <div className="shimmer h-5 w-3/4 rounded" />
                  <div className="shimmer h-3 w-1/2 rounded" />
                  <div className="shimmer mt-6 h-3 w-2/3 rounded" />
                  <div className="shimmer h-3 w-1/2 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#DCCBA6] bg-white px-6 py-20 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#1E1727] to-[#120D19] text-[#D9B872] shadow-sm ring-1 ring-[#D9B872]/25">
              {events.length === 0 ? (
                <CalendarDays size={34} />
              ) : (
                <Search size={34} />
              )}
            </div>

            <h3 className="mt-5 text-xl font-bold text-[#17111F]">
              {events.length === 0
                ? "Belum ada event"
                : "Event tidak ditemukan"}
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#8A7F72]">
              {events.length === 0
                ? "Mulai buat event pertamamu melalui menu di samping."
                : "Coba ubah kata kunci pencarian atau filter status."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredEvents.map((event, index) => {
              const isClicked = clickedId === event.id;
              const parts = dateParts(event.event_date);
              const canManage = ["DRAFT", "PENDING_REVIEW"].includes(
                event.status
              );

              const eventImage =
                event.image_url ||
                event.image ||
                event.poster_url ||
                getEventImage(event.id, event.title);

              return (
                <div
                  key={event.id}
                  className="card-wrapper"
                  style={{
                    animationDelay: `${Math.min(index, 8) * 70}ms`,
                  }}
                >
                  <article
                    onClick={() => handleCardClick(event.id)}
                    className={`event-card group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#EADFC8] bg-white shadow-[0_1px_2px_rgba(23,17,31,0.04),0_10px_28px_-16px_rgba(23,17,31,0.18)] ${
                      isClicked ? "card-press" : ""
                    }`}
                  >
                    {/* POSTER */}
                    <div className="poster-shine relative h-48 w-full overflow-hidden bg-[#17111F]">
                      <img
                        src={
                          eventImage.startsWith?.("/uploads/")
                            ? `http://localhost:5000${eventImage}`
                            : eventImage
                        }
                        alt={event.title}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-[#120D19]/85 via-[#120D19]/15 to-transparent" />

                      {parts && (
                        <div className="absolute left-3 top-3 flex w-12 flex-col items-center overflow-hidden rounded-xl bg-white text-center shadow-lg">
                          <span className="w-full bg-gradient-to-b from-[#DDBC78] to-[#C29B4F] py-0.5 text-[10px] font-bold uppercase text-[#17111F]">
                            {parts.month}
                          </span>

                          <span className="py-1 text-lg font-bold leading-none text-[#17111F]">
                            {parts.day}
                          </span>
                        </div>
                      )}

                      <div className="absolute right-3 top-3">
                        <StatusBadge status={event.status} />
                      </div>

                      <div className="absolute bottom-3 left-4 flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D9B872]/20 text-[#E4C887] backdrop-blur-md ring-1 ring-[#D9B872]/30">
                          <Music2 size={16} />
                        </div>

                        <span className="text-[11px] font-semibold uppercase tracking-wider text-white">
                          {event.genre || "Musik"}
                        </span>
                      </div>
                    </div>

                    {/* CONTENT */}
                    <div className="flex flex-1 flex-col p-5">
                      <h4 className="line-clamp-2 text-lg font-bold leading-snug text-[#17111F] transition-colors group-hover:text-[#A8843E]">
                        {event.title}
                      </h4>

                      <p className="mt-1 line-clamp-1 text-sm font-medium text-[#6F6578]">
                        {event.artist || "Artis belum ditentukan"}
                      </p>

                      <div className="mt-4 space-y-2.5 text-[13px] text-[#3A2F45]">
                        <div className="flex items-center gap-2.5">
                          <CalendarDays
                            size={15}
                            className="shrink-0 text-[#C29B4F]"
                          />
                          {formatDate(event.event_date)}
                        </div>

                        <div className="flex items-center gap-2.5">
                          <MapPin
                            size={15}
                            className="shrink-0 text-[#C29B4F]"
                          />
                          <span className="truncate">
                            {event.venue || event.location || "-"}
                          </span>
                        </div>
                      </div>

                      {/* SEPARATOR */}
                      <div className="relative mt-5">
                        <div className="absolute -left-[1.75rem] top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-[#EADFC8] bg-white" />
                        <div className="absolute -right-[1.75rem] top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-[#EADFC8] bg-white" />
                        <div className="border-t border-dashed border-[#E6DCCB]" />
                      </div>

                      {/* PRICE */}
                      <div className="mt-4 flex items-center justify-between">
                        <div>
                          <p className="text-[11px] text-[#9A8F80]">
                            Harga mulai dari
                          </p>

                          <p className="mt-0.5 flex items-center gap-1.5 text-base font-bold text-[#17111F]">
                            <Ticket size={15} className="text-[#C29B4F]" />
                            {formatCurrency(event.price)}
                          </p>
                        </div>
                      </div>

                      {/* ACTIONS */}
                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCardClick(event.id);
                          }}
                          className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-br from-[#1E1727] to-[#120D19] py-2.5 text-xs font-bold text-[#E4C887] shadow-sm ring-1 ring-[#D9B872]/20 transition hover:ring-[#D9B872]/60 active:scale-95"
                        >
                          <Eye size={15} />
                          Detail
                        </button>

                        {canManage && (
                          <Link
                            href={`/organizer/events/${event.id}/kelola-tiket`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#DDBC78] to-[#C29B4F] py-2.5 text-xs font-bold text-[#17111F] shadow-sm transition hover:from-[#E6C888] hover:to-[#CBA559] active:scale-95"
                          >
                            <Ticket size={15} />
                            Kelola Tiket
                          </Link>
                        )}

                        {canManage && (
                          <Link
                            href={`/organizer/events/${event.id}/edit`}
                            onClick={(e) => e.stopPropagation()}
                            title="Edit Event"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6DCCB] bg-[#FDFBF7] text-[#6F6578] transition hover:border-[#D9B872] hover:bg-[#FAF3DF] hover:text-[#7F6229] active:scale-95"
                          >
                            <Pencil size={15} />
                          </Link>
                        )}

                        {event.status === "DRAFT" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(event);
                            }}
                            disabled={deletingId === event.id}
                            title="Hapus Event"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100 active:scale-95 disabled:opacity-50"
                          >
                            {deletingId === event.id ? (
                              <RefreshCw size={15} className="animate-spin" />
                            ) : (
                              <Trash2 size={15} />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}