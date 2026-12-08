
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
  RefreshCw,
  AlertCircle,
  Pencil,
  Navigation,
  Map,
  ExternalLink,
  Image as ImageIcon,
  Sparkles,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";
const SERVER_URL = "http://localhost:5000";

/* =========================
   HELPERS
========================= */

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

function getToken() {
  if (typeof window === "undefined") return null;

  return (
    localStorage.getItem("tixora_token") ||
    localStorage.getItem("token")
  );
}

function getImageUrl(image) {
  if (!image || typeof image !== "string") return "";

  const value = image.trim().replace(/\\/g, "/");

  if (!value) return "";

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  if (value.startsWith("/")) {
    return `${SERVER_URL}${value}`;
  }

  return `${SERVER_URL}/${value}`;
}

function unwrapData(result) {
  let data = result;

  while (
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    data.data !== undefined
  ) {
    data = data.data;
  }

  return data;
}

function hasCoordinates(lat, lng) {
  if (
    lat === null ||
    lat === undefined ||
    lat === "" ||
    lng === null ||
    lng === undefined ||
    lng === ""
  ) {
    return false;
  }

  const latitude = Number(lat);
  const longitude = Number(lng);

  return (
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

  const query = encodeURIComponent(
    label && String(label).trim()
      ? `${label} ${latitude},${longitude}`
      : `${latitude},${longitude}`
  );

  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/* =========================
   MAIN PAGE
========================= */

export default function OrganizerEventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.id;

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* =========================
     FETCH EVENT DETAIL
  ========================= */

  const fetchEventDetail = useCallback(async () => {
    if (!eventId) return;

    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error(
          "Sesi login tidak ditemukan. Silakan login kembali."
        );
      }

      const response = await fetch(
        `${API_URL}/concerts/${eventId}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message || "Gagal mengambil detail event."
        );
      }

      const eventData = unwrapData(result);

      const eventDetail =
        eventData?.concert ||
        eventData?.event ||
        eventData;

      if (!eventDetail || typeof eventDetail !== "object") {
        throw new Error("Data event tidak ditemukan.");
      }

      setEvent(eventDetail);
    } catch (err) {
      console.error("Fetch event detail error:", err);

      setError(
        err.message ||
          "Terjadi kesalahan saat mengambil event."
      );
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchEventDetail();
  }, [fetchEventDetail]);

  /* =========================
     LOADING
  ========================= */

  if (loading) {
    return (
      <div className="flex min-h-[450px] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D6B76A]/20 bg-[#D6B76A]/10">
            <RefreshCw
              size={25}
              className="animate-spin text-[#B79550]"
            />
          </div>

          <div className="text-center">
            <p className="font-semibold text-[#27251F]">
              Memuat detail event
            </p>

            <p className="mt-1 text-sm text-[#888477]">
              Sedang menyiapkan informasi konser kamu...
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* =========================
     ERROR
  ========================= */

  if (error || !event) {
    return (
      <div className="mx-auto max-w-2xl rounded-[28px] border border-[#E9E4D9] bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <AlertCircle size={28} />
          </div>

          <h2 className="text-lg font-bold text-[#28261F]">
            Detail event belum dapat ditampilkan
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-[#858174]">
            {error || "Data event tidak ditemukan."}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={fetchEventDetail}
              className="rounded-xl bg-[#B99A58] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A48647]"
            >
              Coba Lagi
            </button>

            <button
              onClick={() => router.push("/organizer/events")}
              className="rounded-xl border border-[#E7E1D6] px-5 py-2.5 text-sm font-semibold text-[#5F5B50] transition hover:bg-[#F8F6F1]"
            >
              Kembali ke Event
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* =========================
     EVENT DATA
  ========================= */

  const image =
    event.image_url ||
    event.image ||
    event.poster_url ||
    event.banner ||
    "";

  // Sesuai field database backend.
  const venuePhoto = event.venue_image || "";
  const venueMapImage = event.venue_map_image || "";

  const status = event.status || "DRAFT";

  const statusConfig = {
    DRAFT: {
      label: "Draft",
      dot: "bg-[#B6A98C]",
      text: "text-[#9B855C]",
      background: "bg-[#F4EFE5]",
    },

    PUBLISHED: {
      label: "Dipublikasikan",
      dot: "bg-emerald-500",
      text: "text-emerald-700",
      background: "bg-emerald-50",
    },

    CANCELLED: {
      label: "Dibatalkan",
      dot: "bg-rose-500",
      text: "text-rose-700",
      background: "bg-rose-50",
    },

    COMPLETED: {
      label: "Selesai",
      dot: "bg-slate-500",
      text: "text-slate-700",
      background: "bg-slate-100",
    },
  };

  const currentStatus = statusConfig[status] || null;

  const hasMap = hasCoordinates(
    event.latitude,
    event.longitude
  );

  const canEdit = [
    "DRAFT",
    "PENDING_REVIEW",
  ].includes(status);

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">

      {/* =========================
          HEADER
      ========================= */}

      <div className="space-y-4">
        <Link
          href="/organizer/events"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#8A8477] transition hover:text-[#B29453]"
        >
          <ArrowLeft size={16} />
          Kembali ke daftar event
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#B29453]">
              <Sparkles size={14} />
              Organizer Workspace
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#26241F] sm:text-3xl">
              Detail Konser
            </h1>

            <p className="mt-1 text-sm text-[#898477]">
              Informasi lengkap mengenai konser kamu.
            </p>
          </div>

          {canEdit && (
            <Link
              href={`/organizer/events/${eventId}/edit`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B99A58] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A48647]"
            >
              <Pencil size={15} />
              Edit Event
            </Link>
          )}
        </div>
      </div>

      {/* =========================
          HERO POSTER
      ========================= */}

      <section className="overflow-hidden rounded-[28px] border border-[#E9E1D2] bg-[#201E19] shadow-[0_16px_45px_rgba(32,30,25,0.08)]">
        <div className="relative min-h-[390px] sm:min-h-[480px]">
          {image ? (
            <img
              src={getImageUrl(image)}
              alt={event.title || "Poster event"}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#24221D] via-[#373127] to-[#8D7444]" />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#171510] via-[#171510]/65 to-[#171510]/10" />

          <div className="absolute inset-0 bg-gradient-to-r from-[#171510]/65 via-transparent to-transparent" />

          <div className="relative flex min-h-[390px] flex-col justify-between p-5 sm:min-h-[480px] sm:p-8 lg:p-10">

            <div className="flex flex-wrap items-center gap-2">
              {currentStatus && (
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${currentStatus.background} ${currentStatus.text}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${currentStatus.dot}`}
                  />
                  {currentStatus.label}
                </span>
              )}

              <span className="inline-flex items-center gap-2 rounded-full border border-[#D8C18A]/30 bg-black/25 px-3 py-1.5 text-xs font-medium text-[#E8D4A3] backdrop-blur-md">
                <Music2 size={13} />
                {event.genre || "Musik"}
              </span>
            </div>

            <div className="max-w-3xl">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#D9BF83]">
                <span className="h-px w-7 bg-[#D9BF83]" />
                Concert Experience
              </div>

              <h2 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {event.title || "Tanpa Judul"}
              </h2>

              <p className="mt-3 text-lg font-medium text-white/75 sm:text-xl">
                {event.artist || "Artis belum ditentukan"}
              </p>

              <div className="mt-6 flex flex-col gap-3 text-sm text-white/80 sm:flex-row sm:flex-wrap sm:gap-x-6">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays
                    size={16}
                    className="text-[#D8BC7D]"
                  />
                  {formatDate(event.event_date)}
                </span>

                <span className="inline-flex items-center gap-2">
                  <Clock
                    size={16}
                    className="text-[#D8BC7D]"
                  />
                  {event.event_time || "-"}
                </span>

                <span className="inline-flex items-center gap-2">
                  <MapPin
                    size={16}
                    className="text-[#D8BC7D]"
                  />
                  {event.venue || event.location || "-"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================
          EVENT INFORMATION
      ========================= */}

      <section className="overflow-hidden rounded-[24px] border border-[#EAE4D8] bg-white">
        <div className="border-b border-[#F0ECE5] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F0E6] text-[#AA8B4E]">
              <CalendarDays size={17} />
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#292720]">
                Informasi Event
              </h3>

              <p className="text-xs text-[#999184]">
                Jadwal dan lokasi konser
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-[#F0ECE5]">
          <EventInfoRow
            icon={<CalendarDays size={17} />}
            label="Tanggal acara"
            value={formatDate(event.event_date)}
          />

          <EventInfoRow
            icon={<Clock size={17} />}
            label="Waktu acara"
            value={event.event_time || "-"}
          />

          <EventInfoRow
            icon={<MapPin size={17} />}
            label="Nama venue"
            value={event.venue || "-"}
          />

          <EventInfoRow
            icon={<Navigation size={17} />}
            label="Alamat"
            value={event.location || "-"}
          />

          <EventInfoRow
            icon={<Music2 size={17} />}
            label="Genre"
            value={event.genre || "-"}
          />
        </div>
      </section>

      {/* =========================
          DESCRIPTION
      ========================= */}

      <section className="overflow-hidden rounded-[24px] border border-[#EAE4D8] bg-white shadow-[0_4px_24px_rgba(38,36,31,0.025)]">
        <div className="border-b border-[#F0ECE5] px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F0E6] text-[#AA8B4E]">
              <Music2 size={18} />
            </div>

            <div>
              <h3 className="text-base font-bold text-[#292720]">
                Tentang Konser
              </h3>

              <p className="text-xs text-[#999184]">
                Deskripsi dan detail acara
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {event.description ? (
            <p className="whitespace-pre-line text-sm leading-7 text-[#6F6A5E]">
              {event.description}
            </p>
          ) : (
            <div className="rounded-xl bg-[#F9F7F2] p-4 text-sm text-[#A19A8D]">
              Deskripsi konser belum ditambahkan.
            </div>
          )}
        </div>
      </section>

      {/* =========================
          VENUE PHOTO
          DATABASE: venue_image
      ========================= */}

      {venuePhoto && (
        <section className="overflow-hidden rounded-[24px] border border-[#EAE4D8] bg-white shadow-[0_4px_24px_rgba(38,36,31,0.025)]">
          <div className="border-b border-[#F0ECE5] px-5 py-5 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F0E6] text-[#AA8B4E]">
                <ImageIcon size={18} />
              </div>

              <div>
                <h3 className="text-base font-bold text-[#292720]">
                  Foto Venue
                </h3>

                <p className="text-xs text-[#999184]">
                  Gambaran lokasi penyelenggaraan konser
                </p>
              </div>
            </div>
          </div>

          <a
            href={getImageUrl(venuePhoto)}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative block overflow-hidden bg-[#F9F7F2]"
          >
            <img
              src={getImageUrl(venuePhoto)}
              alt={`Foto venue ${event.venue || ""}`}
              className="max-h-[500px] min-h-[200px] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />

            <div className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-xl bg-black/55 px-3 py-2 text-xs font-semibold text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
              <ExternalLink size={13} />
              Buka Foto
            </div>
          </a>
        </section>
      )}

      {/* =========================
          VENUE MAP IMAGE
          DATABASE: venue_map_image
      ========================= */}

      {venueMapImage && (
        <section className="overflow-hidden rounded-[24px] border border-[#EAE4D8] bg-white shadow-[0_4px_24px_rgba(38,36,31,0.025)]">
          <div className="border-b border-[#F0ECE5] px-5 py-5 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F0E6] text-[#AA8B4E]">
                <Map size={18} />
              </div>

              <div>
                <h3 className="text-base font-bold text-[#292720]">
                  Denah Venue
                </h3>

                <p className="text-xs text-[#999184]">
                  Gambar denah dan tata letak area konser
                </p>
              </div>
            </div>
          </div>

          <a
            href={getImageUrl(venueMapImage)}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative block overflow-hidden bg-[#F9F7F2] p-3 sm:p-5"
          >
            <img
              src={getImageUrl(venueMapImage)}
              alt={`Denah venue ${event.venue || event.title || ""}`}
              className="mx-auto max-h-[650px] w-full rounded-xl object-contain"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />

            <div className="mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-[#927849] transition group-hover:text-[#AA8B4E]">
              <ExternalLink size={14} />
              Buka gambar denah ukuran penuh
            </div>
          </a>
        </section>
      )}

      {/* =========================
          LOCATION
      ========================= */}

      {(hasMap || event.venue || event.location) && (
        <section className="overflow-hidden rounded-[24px] border border-[#EAE4D8] bg-white shadow-[0_4px_24px_rgba(38,36,31,0.025)]">
          <div className="border-b border-[#F0ECE5] px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F0E6] text-[#AA8B4E]">
                  <MapPin size={18} />
                </div>

                <div>
                  <h3 className="text-base font-bold text-[#292720]">
                    Venue & Lokasi
                  </h3>

                  <p className="text-xs text-[#999184]">
                    Lokasi penyelenggaraan konser
                  </p>
                </div>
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
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E4DCCB] px-3 py-2 text-xs font-semibold text-[#796746] transition hover:bg-[#FAF7F0]"
                >
                  <Navigation size={14} />
                  Petunjuk Maps
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex items-start gap-3 rounded-2xl bg-[#F9F7F2] p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFE8D9] text-[#AA8B4E]">
                <MapPin size={17} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#373329]">
                  {event.venue || "Venue belum ditentukan"}
                </p>

                <p className="mt-1 text-sm leading-6 text-[#8A8274]">
                  {event.location ||
                    "Alamat lokasi belum ditentukan"}
                </p>

                {hasMap && (
                  <p className="mt-2 text-xs text-[#A29A8C]">
                    Koordinat:{" "}
                    {Number(event.latitude).toFixed(6)},{" "}
                    {Number(event.longitude).toFixed(6)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {hasMap && (
            <div className="border-t border-[#F0ECE5]">
              <div className="flex items-center gap-2 px-5 py-4 sm:px-6">
                <Map
                  size={15}
                  className="text-[#AA8B4E]"
                />

                <span className="text-sm font-semibold text-[#5D5647]">
                  Peta lokasi
                </span>
              </div>

              <iframe
                title="Peta Lokasi Event"
                src={getMapsEmbedUrl(
                  event.latitude,
                  event.longitude
                )}
                className="h-[280px] w-full border-0 sm:h-[340px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/* =========================
   COMPONENTS
========================= */

function EventInfoRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3 px-5 py-4 sm:px-6">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8F5EF] text-[#AA8B4E]">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-[#9B9385]">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold text-[#363329]">
          {value}
        </p>
      </div>
    </div>
  );
}
