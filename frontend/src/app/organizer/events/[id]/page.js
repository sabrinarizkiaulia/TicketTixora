"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  Music2,
  Ticket,
  Users,
  Armchair,
  RefreshCw,
  AlertCircle,
  Pencil,
  CheckCircle2,
  TrendingUp,
  BarChart3,
  ArrowUpRight,
  ChevronRight,
  CircleDollarSign,
  Navigation,
  Map,
  ExternalLink,
  Image as ImageIcon,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";
const SERVER_URL = "http://localhost:5000";

const statusConfig = {
  DRAFT: {
    label: "Draft",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
  PENDING_REVIEW: {
    label: "Menunggu Review",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  PUBLISHED: {
    label: "Dipublikasikan",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  CANCELLED: {
    label: "Dibatalkan",
    className: "bg-red-50 text-red-700 border-red-200",
  },
  COMPLETED: {
    label: "Selesai",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
};

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("id-ID");
}

function getToken() {
  if (typeof window === "undefined") return null;

  return (
    localStorage.getItem("tixora_token") ||
    localStorage.getItem("token")
  );
}

function getImageUrl(image) {
  if (!image) return "";
  if (image.startsWith("http")) return image;
  if (image.startsWith("/")) return `${SERVER_URL}${image}`;
  return `${SERVER_URL}/${image}`;
}

function unwrapData(result) {
  if (result?.data !== undefined) return result.data;
  return result;
}

// ==========================================
// HELPER MAPS — TAMBAHAN
// ==========================================
function hasCoordinates(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);

  return (
    lat !== null &&
    lat !== undefined &&
    lat !== "" &&
    lng !== null &&
    lng !== undefined &&
    lng !== "" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    !(latitude === 0 && longitude === 0)
  );
}

function getMapsEmbedUrl(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  const delta = 0.01;
  const bbox = `${longitude - delta},${latitude - delta},${longitude + delta},${latitude + delta}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;
}

function getMapsDirectionUrl(lat, lng, label) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (label && String(label).trim() !== "") {
    const query = encodeURIComponent(`${label} ${latitude},${longitude}`);
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
}

export default function OrganizerEventDetailPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = params?.id;

  const [event, setEvent] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEventDetail = useCallback(async () => {
    if (!eventId) return;

    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
      }

      const headers = {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      };

      const [eventResponse, categoryResponse] = await Promise.all([
        fetch(`${API_URL}/concerts/${eventId}`, {
          method: "GET",
          headers,
          cache: "no-store",
        }),
        fetch(`${API_URL}/ticket-categories/concert/${eventId}`, {
          method: "GET",
          headers,
          cache: "no-store",
        }),
      ]);

      const eventResult = await eventResponse.json();
      const categoryResult = await categoryResponse.json();

      if (!eventResponse.ok || eventResult.success === false) {
        throw new Error(
          eventResult.message || "Gagal mengambil detail event."
        );
      }

      if (!categoryResponse.ok || categoryResult.success === false) {
        throw new Error(
          categoryResult.message || "Gagal mengambil kategori tiket."
        );
      }

      const eventData = unwrapData(eventResult);

      setEvent(eventData?.concert || eventData?.event || eventData);

      const categoryData = unwrapData(categoryResult);

      setCategories(
        Array.isArray(categoryData)
          ? categoryData
          : Array.isArray(categoryData?.categories)
          ? categoryData.categories
          : []
      );
    } catch (err) {
      console.error("Fetch event detail error:", err);
      setError(err.message || "Terjadi kesalahan saat mengambil event.");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchEventDetail();
  }, [fetchEventDetail]);

  const totalQuota = categories.reduce(
    (total, category) => total + Number(category.quota || 0),
    0
  );

  const totalSold = categories.reduce(
    (total, category) => total + Number(category.sold_tickets || 0),
    0
  );

  const totalPending = categories.reduce(
    (total, category) => total + Number(category.pending_tickets || 0),
    0
  );

  const totalAvailable = Math.max(
    totalQuota - totalSold - totalPending,
    0
  );

  const overallPercent =
    totalQuota > 0
      ? Math.min(Math.round((totalSold / totalQuota) * 100), 100)
      : 0;

  const estimatedRevenue = categories.reduce(
    (total, category) =>
      total +
      Number(category.price || 0) *
        Number(category.sold_tickets || 0),
    0
  );

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw
            size={28}
            className="animate-spin text-[#7541A6]"
          />
          <p className="text-sm text-slate-500">
            Memuat detail event...
          </p>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-white p-8">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertCircle size={28} />
          </div>

          <h2 className="text-lg font-bold text-slate-900">
            Gagal memuat detail event
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {error || "Data event tidak ditemukan."}
          </p>

          <div className="mt-6 flex gap-3">
            <button
              onClick={fetchEventDetail}
              className="rounded-xl bg-[#241631] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#352344]"
            >
              Coba Lagi
            </button>

            <button
              onClick={() => router.push("/organizer/events")}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Kembali
            </button>
          </div>
        </div>
      </div>
    );
  }

  const image =
    event.image_url ||
    event.image ||
    event.poster_url ||
    event.banner ||
    "";

  const venuePhoto =
    event.venue_image ||
    event.venue_photo ||
    event.venue_url ||
    "";

  const status = event.status || "DRAFT";
  const currentStatus = statusConfig[status] || statusConfig.DRAFT;

  // Cek koordinat & foto venue sekali agar dipakai di beberapa tempat
  const hasMap = hasCoordinates(event.latitude, event.longitude);
  const hasVenuePhoto = !!venuePhoto;

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">

      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/organizer/events"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-[#7541A6]"
          >
            <ArrowLeft size={16} />
            Kembali ke event
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Detail Event
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Informasi dan perkembangan penjualan tiket event kamu.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/organizer/events/${eventId}/kelola-tiket`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-[#7541A6]/30 hover:bg-purple-50"
          >
            <Ticket size={17} />
            Kelola Tiket
          </Link>

          {["DRAFT", "PENDING_REVIEW"].includes(status) && (
            <Link
              href={`/organizer/events/${eventId}/edit`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#241631] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#382347]"
            >
              <Pencil size={16} />
              Edit Event
            </Link>
          )}
        </div>
      </div>

      {/* EVENT BANNER */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="relative h-[280px] sm:h-[360px]">
          {image ? (
            <img
              src={getImageUrl(image)}
              alt={event.title || "Poster event"}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#241631] via-[#392448] to-[#5B3C70]">
              <Music2 size={72} className="text-white/20" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#160F20] via-[#160F20]/35 to-transparent" />

          <div className="absolute left-5 top-5 sm:left-7 sm:top-7">
            <span
              className={`inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-semibold ${currentStatus.className}`}
            >
              {currentStatus.label}
            </span>
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-9">
            <p className="mb-2 text-sm font-semibold text-[#D6B879]">
              {event.genre || "Musik"}
            </p>

            <h2 className="max-w-3xl text-2xl font-bold leading-tight text-white sm:text-4xl">
              {event.title || "Tanpa Judul"}
            </h2>

            <p className="mt-2 text-sm font-medium text-white/75 sm:text-base">
              {event.artist || "Artis belum ditentukan"}
            </p>
          </div>
        </div>

        {/* EVENT QUICK INFO */}
        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <QuickInfo
            icon={<CalendarDays size={18} />}
            label="Tanggal Event"
            value={formatDate(event.event_date)}
          />

          <QuickInfo
            icon={<Clock size={18} />}
            label="Waktu"
            value={event.event_time || "-"}
          />

          <QuickInfo
            icon={<MapPin size={18} />}
            label="Lokasi"
            value={event.venue || event.location || "-"}
          />
        </div>
      </section>

      {/* MAIN CONTENT */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* LEFT CONTENT */}
        <div className="space-y-6 xl:col-span-2">

          {/* RINGKASAN PENJUALAN */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Penjualan Tiket
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Ringkasan performa penjualan event
                </p>
              </div>

              <button
                onClick={fetchEventDetail}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <SummaryItem
                label="Total Kuota"
                value={formatNumber(totalQuota)}
                icon={<Ticket size={17} />}
              />

              <SummaryItem
                label="Terjual"
                value={formatNumber(totalSold)}
                icon={<CheckCircle2 size={17} />}
                color="text-emerald-600"
              />

              <SummaryItem
                label="Pending"
                value={formatNumber(totalPending)}
                icon={<Clock size={17} />}
                color="text-amber-600"
              />

              <SummaryItem
                label="Tersedia"
                value={formatNumber(totalAvailable)}
                icon={<Users size={17} />}
                color="text-[#7541A6]"
              />
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-600">
                  Tingkat penjualan
                </span>
                <span className="text-sm font-bold text-[#7541A6]">
                  {overallPercent}%
                </span>
              </div>

              <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[#7541A6] transition-all duration-500"
                  style={{ width: `${overallPercent}%` }}
                />
              </div>

              <p className="mt-2 text-xs text-slate-500">
                {formatNumber(totalSold)} dari {formatNumber(totalQuota)} tiket terjual
              </p>
            </div>
          </section>

          {/* KATEGORI TIKET */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Kategori Tiket
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Kuota dan penjualan berdasarkan kategori
                </p>
              </div>

              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                {categories.length} kategori
              </span>
            </div>

            {categories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 px-6 py-10 text-center">
                <Ticket
                  size={30}
                  className="mx-auto text-slate-300"
                />

                <h4 className="mt-3 font-semibold text-slate-800">
                  Belum ada kategori tiket
                </h4>

                <p className="mt-1 text-sm text-slate-500">
                  Buat kategori tiket untuk mulai mengatur kuota event.
                </p>

                <Link
                  href={`/organizer/events/${eventId}/kelola-tiket`}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#241631] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#382347]"
                >
                  <Ticket size={16} />
                  Tambah Kategori
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {categories.map((category) => {
                  const quota = Number(category.quota || 0);
                  const sold = Number(category.sold_tickets || 0);
                  const pending = Number(category.pending_tickets || 0);

                  const available = Number(
                    category.available_quota ??
                      Math.max(quota - sold - pending, 0)
                  );

                  const percent =
                    quota > 0
                      ? Math.min(Math.round((sold / quota) * 100), 100)
                      : 0;

                  return (
                    <div
                      key={category.id}
                      className="rounded-xl border border-slate-200 p-4 transition hover:border-[#7541A6]/30"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <h4 className="font-bold text-slate-900">
                            {category.name}
                          </h4>

                          <p className="mt-1 text-base font-semibold text-[#7541A6]">
                            {formatCurrency(category.price)}
                          </p>
                        </div>

                        <Link
                          href={`/organizer/events/${eventId}/seats?category_id=${category.id}`}
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-[#7541A6] hover:bg-purple-50 hover:text-[#7541A6]"
                        >
                          <Armchair size={16} />
                          Layout Kursi
                          <ChevronRight size={15} />
                        </Link>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <TicketStat label="Kuota" value={quota} />
                        <TicketStat label="Terjual" value={sold} />
                        <TicketStat
                          label="Pending"
                          value={pending}
                          valueClass="text-amber-600"
                        />
                        <TicketStat
                          label="Tersedia"
                          value={available}
                          valueClass="text-emerald-600"
                        />
                      </div>

                      <div className="mt-4">
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="text-slate-500">
                            Tiket terjual
                          </span>
                          <span className="font-semibold text-slate-700">
                            {percent}%
                          </span>
                        </div>

                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#7541A6] transition-all"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* INFORMASI EVENT */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-5">
              <h3 className="text-base font-bold text-slate-900">
                Informasi Event
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Detail pelaksanaan dan deskripsi acara
              </p>
            </div>

            {event.description ? (
              <p className="whitespace-pre-line text-sm leading-7 text-slate-600">
                {event.description}
              </p>
            ) : (
              <p className="text-sm text-slate-400">
                Belum ada deskripsi event.
              </p>
            )}
          </section>

          {/* LOKASI EVENT — FOTO VENUE + MAPS (TAMBAHAN) */}
          {(hasVenuePhoto || hasMap) && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Lokasi Event
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Foto venue dan peta lokasi pelaksanaan event
                  </p>
                </div>

                {hasMap && (
                  <a
                    href={getMapsDirectionUrl(
                      event.latitude,
                      event.longitude,
                      event.venue || event.location
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-[#7541A6] hover:bg-purple-50 hover:text-[#7541A6]"
                  >
                    <Navigation size={15} />
                    Buka di Maps
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

                {/* FOTO VENUE */}
                {hasVenuePhoto ? (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-2 border-b border-slate-100 bg-white px-4 py-3">
                      <ImageIcon size={15} className="text-[#7541A6]" />
                      <span className="text-xs font-semibold text-slate-700">
                        Foto Venue
                      </span>
                    </div>

                    <a
                      href={getImageUrl(venuePhoto)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative block h-[240px] overflow-hidden sm:h-[280px]"
                    >
                      <img
                        src={getImageUrl(venuePhoto)}
                        alt={event.venue || "Foto venue"}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />

                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />

                      <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-black/60 px-2.5 py-1.5 text-xs font-semibold text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                        <ExternalLink size={12} />
                        Buka Foto
                      </div>
                    </a>
                  </div>
                ) : (
                  <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 sm:h-[280px]">
                    <ImageIcon size={30} className="text-slate-300" />
                    <p className="mt-2 text-sm font-medium text-slate-500">
                      Foto venue belum diunggah
                    </p>
                  </div>
                )}

                {/* PETA */}
                {hasMap ? (
                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Map size={15} className="text-[#7541A6]" />
                        <span className="text-xs font-semibold text-slate-700">
                          Peta Lokasi
                        </span>
                      </div>

                      <a
                        href={getMapsDirectionUrl(
                          event.latitude,
                          event.longitude,
                          event.venue || event.location
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#7541A6] hover:underline"
                      >
                        Lihat
                        <ExternalLink size={11} />
                      </a>
                    </div>

                    <iframe
                      title="Peta Lokasi Event"
                      src={getMapsEmbedUrl(
                        event.latitude,
                        event.longitude
                      )}
                      className="h-[240px] w-full border-0 sm:h-[280px]"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </div>
                ) : (
                  <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 sm:h-[280px]">
                    <Map size={30} className="text-slate-300" />
                    <p className="mt-2 text-sm font-medium text-slate-500">
                      Koordinat lokasi belum diisi
                    </p>
                  </div>
                )}
              </div>

              {/* DETAIL ALAMAT */}
              <div className="mt-4 flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#7541A6]/10 text-[#7541A6]">
                  <MapPin size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800">
                    {event.venue || "Venue belum ditentukan"}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {event.location || "Lokasi belum ditentukan"}
                  </p>
                  {hasMap && (
                    <p className="mt-1 text-xs font-mono text-slate-400">
                      {Number(event.latitude).toFixed(6)},{" "}
                      {Number(event.longitude).toFixed(6)}
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>

        {/* RIGHT SIDEBAR */}
        <aside className="space-y-6">
          <div className="xl:sticky xl:top-24 space-y-5">

            {/* ESTIMASI PENDAPATAN */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CircleDollarSign size={20} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    Estimasi Pendapatan
                  </p>
                  <h3 className="mt-0.5 text-xl font-bold text-slate-900">
                    {formatCurrency(estimatedRevenue)}
                  </h3>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Perhitungan berdasarkan tiket terjual dikalikan harga kategori. Nilai ini bukan laporan pembayaran final.
              </p>
            </section>

            {/* RINGKASAN EVENT */}
            <section className="rounded-2xl bg-[#241631] p-5 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white/60">
                    Performa Event
                  </p>
                  <h3 className="mt-1 text-lg font-bold">
                    Ringkasan Penjualan
                  </h3>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#D6B879]">
                  <BarChart3 size={19} />
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <SidebarStat
                  label="Total Kuota"
                  value={formatNumber(totalQuota)}
                  icon={<Ticket size={16} />}
                />

                <SidebarStat
                  label="Tiket Terjual"
                  value={formatNumber(totalSold)}
                  icon={<CheckCircle2 size={16} />}
                  valueColor="text-emerald-300"
                />

                <SidebarStat
                  label="Pesanan Pending"
                  value={formatNumber(totalPending)}
                  icon={<Clock size={16} />}
                  valueColor="text-amber-300"
                />

                <SidebarStat
                  label="Tiket Tersedia"
                  value={formatNumber(totalAvailable)}
                  icon={<Users size={16} />}
                  valueColor="text-[#D6B879]"
                />
              </div>

              <div className="mt-6 border-t border-white/10 pt-5">
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-white/60">Tingkat penjualan</span>
                  <span className="font-bold text-[#D6B879]">
                    {overallPercent}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#D6B879]"
                    style={{ width: `${overallPercent}%` }}
                  />
                </div>
              </div>
            </section>

            {/* QUICK ACTION */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-slate-900">
                Pengelolaan Event
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Akses pengaturan tiket dan event kamu.
              </p>

              <div className="mt-4 space-y-2">
                <Link
                  href={`/organizer/events/${eventId}/kelola-tiket`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2.5">
                    <Ticket size={17} className="text-[#7541A6]" />
                    Kelola Kategori Tiket
                  </span>
                  <ArrowUpRight size={16} className="text-slate-400" />
                </Link>

                {categories.length > 0 && (
                  <Link
                    href={`/organizer/events/${eventId}/seats?category_id=${categories[0].id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2.5">
                      <Armchair size={17} className="text-[#7541A6]" />
                      Kelola Layout Kursi
                    </span>
                    <ArrowUpRight size={16} className="text-slate-400" />
                  </Link>
                )}
              </div>
            </section>

            {/* MINI MAP + FOTO SIDEBAR (TAMBAHAN) */}
            {(hasVenuePhoto || hasMap) && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <MapPin size={17} className="text-[#7541A6]" />
                    <h4 className="text-sm font-bold text-slate-900">
                      Lokasi & Venue
                    </h4>
                  </div>
                  {hasMap && (
                    <a
                      href={getMapsDirectionUrl(
                        event.latitude,
                        event.longitude,
                        event.venue || event.location
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#7541A6] hover:underline"
                    >
                      Lihat
                    </a>
                  )}
                </div>

                {/* Foto venue mini */}
                {hasVenuePhoto && (
                  <a
                    href={getImageUrl(venuePhoto)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative block h-[150px] overflow-hidden border-b border-slate-100"
                  >
                    <img
                      src={getImageUrl(venuePhoto)}
                      alt={event.venue || "Foto venue"}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                    <div className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-md bg-black/60 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur">
                      <ImageIcon size={11} />
                      Foto Venue
                    </div>
                  </a>
                )}

                {/* Mini map */}
                {hasMap && (
                  <a
                    href={getMapsDirectionUrl(
                      event.latitude,
                      event.longitude,
                      event.venue || event.location
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <iframe
                      title="Mini Peta Lokasi"
                      src={getMapsEmbedUrl(
                        event.latitude,
                        event.longitude
                      )}
                      className="h-[180px] w-full border-0 pointer-events-none"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </a>
                )}

                <div className="px-5 py-3">
                  <p className="text-xs font-medium text-slate-700 truncate">
                    {event.venue || "Venue belum ditentukan"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 truncate">
                    {event.location || "-"}
                  </p>
                </div>
              </section>
            )}

            {/* TIPS */}
            <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-5">
              <div className="flex items-center gap-2.5">
                <TrendingUp size={18} className="text-[#7541A6]" />
                <h4 className="text-sm font-bold text-[#35213D]">
                  Informasi Penjualan
                </h4>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Pesanan berstatus pending belum dihitung sebagai tiket terjual. Kuota akan menyesuaikan dengan status transaksi sesuai sistem.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* COMPONENTS */

function QuickInfo({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3 px-5 py-4 sm:px-6">
      <div className="mt-0.5 text-[#7541A6]">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-slate-800">
          {value}
        </p>
      </div>
    </div>
  );
}

function SummaryItem({ label, value, icon, color = "text-slate-700" }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
      <div className={`mb-2 ${color}`}>{icon}</div>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-bold ${color}`}>
        {value}
      </p>
    </div>
  );
}

function TicketStat({ label, value, valueClass = "text-slate-800" }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2.5">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-base font-bold ${valueClass}`}>
        {formatNumber(value)}
      </p>
    </div>
  );
}

function SidebarStat({ label, value, icon, valueColor = "text-white" }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5 text-sm text-white/60">
        {icon}
        <span>{label}</span>
      </div>

      <span className={`text-sm font-bold ${valueColor}`}>
        {value}
      </span>
    </div>
  );
}