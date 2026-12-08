
"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Music2,
  Ticket,
  ShieldCheck,
  CheckCircle2,
  LoaderCircle,
  Download,
  Armchair,
  ScanLine,
  AlertCircle,
  Image as ImageIcon,
  ImageDown,
} from "lucide-react";

import { customerApi, API_BASE } from "@/lib/api";
import { QRCodeCanvas } from "qrcode.react";
import html2canvas from "html2canvas";

// ======================================================
// KONFIGURASI
// ======================================================

const SERVER_URL = API_BASE.replace(/\/api\/?$/, "");

// ======================================================
// HELPER DATA API
// ======================================================

function extractArray(response) {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.data?.data)) {
    return response.data.data;
  }

  if (Array.isArray(response?.tickets)) {
    return response.tickets;
  }

  if (Array.isArray(response?.data?.tickets)) {
    return response.data.tickets;
  }

  return [];
}

function extractObject(response) {
  let result = response;

  // Membuka beberapa kemungkinan struktur response API:
  // { data: {...} }
  // { data: { data: {...} } }
  // { data: { concert: {...} } }

  for (let i = 0; i < 4; i += 1) {
    if (!result || typeof result !== "object") break;

    if (Array.isArray(result)) break;

    if (result.concert && typeof result.concert === "object") {
      result = result.concert;
      continue;
    }

    if (result.data && typeof result.data === "object") {
      result = result.data;
      continue;
    }

    break;
  }

  return result && typeof result === "object" ? result : {};
}

// ======================================================
// HELPER GAMBAR
// ======================================================

function getImageUrl(path) {
  if (!path || typeof path !== "string") return null;

  const cleanPath = path.trim();

  if (!cleanPath) return null;

  if (
    cleanPath.startsWith("http://") ||
    cleanPath.startsWith("https://") ||
    cleanPath.startsWith("data:")
  ) {
    return cleanPath;
  }

  return `${SERVER_URL}${cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`}`;
}

function getPosterFromData(ticket, concert) {
  const rawPath =
    ticket?.poster_url ||
    ticket?.poster ||
    ticket?.concert_poster ||
    ticket?.event_poster ||
    ticket?.concert_image_url ||
    ticket?.image_url ||
    ticket?.image ||
    ticket?.banner_url ||
    ticket?.banner ||
    ticket?.concert?.poster_url ||
    ticket?.concert?.image_url ||
    ticket?.concert?.image ||
    ticket?.event?.poster_url ||
    ticket?.event?.image_url ||
    ticket?.event?.image ||
    concert?.poster_url ||
    concert?.poster ||
    concert?.image_url ||
    concert?.image ||
    concert?.banner_url ||
    concert?.banner ||
    null;

  return getImageUrl(rawPath);
}

// ======================================================
// HELPER FORMAT
// ======================================================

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

function formatTime(value) {
  if (!value) return "";

  return String(value).slice(0, 5);
}

function getTicketCode(ticket) {
  return (
    ticket?.ticket_code ||
    ticket?.ticketCode ||
    `TIX-${ticket?.ticket_id || ticket?.id || "UNKNOWN"}`
  );
}

function getTicketId(ticket) {
  return ticket?.ticket_id ?? ticket?.id;
}

function getOrderId(ticket) {
  return (
    ticket?.order_id ??
    ticket?.orderId ??
    ticket?.ticket_order_id ??
    ticket?.order?.id ??
    null
  );
}

function getConcertId(ticket) {
  return (
    ticket?.concert_id ??
    ticket?.concertId ??
    ticket?.event_id ??
    ticket?.concert?.id ??
    ticket?.event?.id ??
    null
  );
}

// ======================================================
// KOMPONEN POSTER
// ======================================================

function ConcertPoster({ src, title, className = "" }) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [src]);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#f0ebf4] to-[#e8e0ef] ${className}`}
    >
      {src && !imageError ? (
        <img
          src={src}
          alt={`Poster ${title}`}
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-[#9b83aa]">
          <ImageIcon size={40} strokeWidth={1.5} />

          <span className="text-center text-[10px] font-bold uppercase tracking-widest leading-tight">
            Poster Tidak Tersedia
          </span>
        </div>
      )}
    </div>
  );
}

// ======================================================
// KOMPONEN SATU E-TICKET
// ======================================================

function SingleTicketCard({ ticket, concert }) {
  const ticketCardRef = useRef(null);

  const [savingTicket, setSavingTicket] = useState(false);

  const ticketCode = getTicketCode(ticket);

  const qrValue =
    ticket?.qr_token ||
    ticket?.qrToken ||
    ticket?.ticket_code ||
    ticketCode;

  const poster = getPosterFromData(ticket, concert);

  const eventTitle =
    ticket?.concert_title ||
    ticket?.event_title ||
    ticket?.title ||
    concert?.title ||
    concert?.concert_title ||
    "Konser Musik";

  const artist =
    ticket?.artist ||
    concert?.artist ||
    "Live Music";

  const venue =
    ticket?.venue ||
    concert?.venue ||
    "-";

  const location =
    ticket?.location ||
    concert?.location ||
    "";

  const eventDate =
    ticket?.event_date ||
    concert?.event_date ||
    concert?.date ||
    null;

  const eventTime =
    ticket?.event_time ||
    concert?.event_time ||
    concert?.time ||
    null;

  const category =
    ticket?.category_name ||
    ticket?.ticket_category_name ||
    ticket?.category ||
    ticket?.ticket_category?.name ||
    "Reguler";

  const ticketStatus =
    ticket?.status ||
    ticket?.ticket_status ||
    "VALID";

  // ====================================================
  // DOWNLOAD QR SAJA
  // ====================================================

  const handleDownloadQR = () => {
    const canvas = document.getElementById(`qr-${ticketCode}`);

    if (!canvas) {
      alert("QR Code belum tersedia.");
      return;
    }

    const link = document.createElement("a");

    link.href = canvas.toDataURL("image/png");
    link.download = `QR-${ticketCode}.png`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ====================================================
  // DOWNLOAD SELURUH E-TICKET
  // ====================================================

  const handleDownloadETicket = async () => {
    if (!ticketCardRef.current || savingTicket) return;

    try {
      setSavingTicket(true);

      await document.fonts.ready;

      const images = Array.from(
        ticketCardRef.current.querySelectorAll("img")
      );

      await Promise.all(
        images.map((img) => {
          if (img.complete) {
            return Promise.resolve();
          }

          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
        })
      );

      const canvas = await html2canvas(ticketCardRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#ffffff",
        logging: false,
        imageTimeout: 15000,
        scrollX: 0,
        scrollY: -window.scrollY,
      });

      const link = document.createElement("a");

      link.download = `E-Ticket-${ticketCode}.png`;
      link.href = canvas.toDataURL("image/png");

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Gagal mengunduh E-Ticket:", error);

      alert("Gagal menyimpan E-Ticket. Silakan coba lagi.");
    } finally {
      setSavingTicket(false);
    }
  };

  return (
    <article
      ref={ticketCardRef}
      className="relative overflow-hidden rounded-[2rem] border border-[#e7dfed] bg-white shadow-[0_8px_30px_rgba(40,20,60,0.06)]"
    >
      {/* HEADER TIKET */}

      <div className="relative overflow-hidden bg-gradient-to-r from-[#2b1b39] via-[#3d2a4d] to-[#2b1b39] px-6 py-6 text-white sm:px-8">
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Music2 size={18} className="text-[#e8c77e]" />

              <span className="text-sm font-black tracking-[0.18em]">
                TICKETTIXORA
              </span>
            </div>

            <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.2em] text-purple-200">
              Official Digital Concert Ticket
            </p>

            <h3 className="mt-1 text-xl font-black sm:text-2xl">
              {eventTitle}
            </h3>

            <p className="mt-1 text-sm font-semibold text-[#e8c77e]">
              {artist}
            </p>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#e8c77e]/30 bg-[#e8c77e]/10 text-[#e8c77e]">
            <Ticket size={22} />
          </div>
        </div>
      </div>

      {/* BODY TIKET */}

      <div className="grid lg:grid-cols-[1fr_260px]">
        {/* KIRI: POSTER DAN INFORMASI */}

        <div className="min-w-0 p-6 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-[180px_1fr]">
            <ConcertPoster
              src={poster}
              title={eventTitle}
              className="h-56 w-full rounded-xl shadow-inner sm:h-full"
            />

            <div className="flex flex-col justify-center">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#9b7bb5]">
                Ticket Information
              </span>

              <div className="mt-5 space-y-4">
                {/* TANGGAL */}

                <div className="flex items-start gap-3">
                  <CalendarDays
                    size={18}
                    className="mt-0.5 shrink-0 text-[#7541A6]"
                  />

                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      Tanggal & Waktu
                    </p>

                    <p className="mt-1 text-sm font-bold text-slate-800">
                      {formatDate(eventDate)}

                      {eventTime
                        ? ` • ${formatTime(eventTime)} WIB`
                        : ""}
                    </p>
                  </div>
                </div>

                {/* LOKASI */}

                <div className="flex items-start gap-3">
                  <MapPin
                    size={18}
                    className="mt-0.5 shrink-0 text-[#7541A6]"
                  />

                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      Lokasi
                    </p>

                    <p className="mt-1 text-sm font-bold leading-snug text-slate-800">
                      {venue}
                      {location ? `, ${location}` : ""}
                    </p>
                  </div>
                </div>

                {/* KATEGORI */}

                <div className="flex items-start gap-3">
                  <Armchair
                    size={18}
                    className="mt-0.5 shrink-0 text-[#7541A6]"
                  />

                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      Kategori
                    </p>

                    <p className="mt-1 text-sm font-bold text-slate-800">
                      {category}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* GARIS SOBEK */}

          <div className="relative my-8 border-t-2 border-dashed border-[#e9e2ef]">
            <div className="absolute -left-10 -top-3 h-6 w-6 rounded-full border-r-2 border-[#e9e2ef] bg-[#faf9fc]" />

            <div className="absolute -right-10 -top-3 h-6 w-6 rounded-full border-l-2 border-[#e9e2ef] bg-[#faf9fc]" />
          </div>

          {/* NOMOR TIKET */}

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-400">
                Ticket Number
              </p>

              <p className="mt-1.5 break-all font-mono text-lg font-black tracking-wider text-[#352044]">
                {ticketCode}
              </p>
            </div>

            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-4 py-2 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 shadow-sm">
              <CheckCircle2 size={14} />
              {ticketStatus}
            </span>
          </div>
        </div>

        {/* KANAN: QR CODE */}

        <div className="relative flex flex-col items-center justify-center border-t border-[#e9e2ef] bg-gradient-to-b from-[#faf8fc] to-white p-6 lg:border-l lg:border-t-0">
          <div className="mb-5 text-center">
            <div className="mb-2 flex items-center justify-center gap-1.5 text-[#7541A6]">
              <ScanLine size={16} />

              <span className="text-[10px] font-extrabold uppercase tracking-[0.2em]">
                Scan To Enter
              </span>
            </div>
          </div>

          {/* QR CODE */}

          <div className="rounded-2xl border border-[#e9e2ef] bg-white p-3 shadow-lg">
            <QRCodeCanvas
              id={`qr-${ticketCode}`}
              value={String(qrValue)}
              size={160}
              level="H"
              includeMargin={true}
            />
          </div>

          {/* TOMBOL DOWNLOAD TIDAK MASUK PNG */}

          <div
            data-html2canvas-ignore="true"
            className="mt-6 flex w-full flex-col gap-3"
          >
            <button
              type="button"
              onClick={handleDownloadQR}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7541A6] px-5 py-3 text-xs font-extrabold text-white shadow-md transition hover:bg-[#60358b] hover:shadow-lg active:scale-95"
            >
              <Download size={16} />
              Simpan QR
            </button>

            <button
              type="button"
              onClick={handleDownloadETicket}
              disabled={savingTicket}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#7541A6] bg-white px-5 py-3 text-xs font-extrabold text-[#7541A6] shadow-sm transition hover:bg-[#f6f0fb] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingTicket ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Menyimpan E-Ticket...
                </>
              ) : (
                <>
                  <ImageDown size={16} />
                  Simpan E-Ticket PNG
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* FOOTER TIKET */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee8f3] bg-[#faf9fc] px-6 py-4 sm:px-8">
        <div className="flex items-center gap-2">
          <ShieldCheck size={15} className="text-[#7541A6]" />

          <span className="text-[10px] font-bold text-slate-500">
            Tiket Resmi TicketTixora
          </span>
        </div>

        <span className="text-[10px] font-bold uppercase tracking-widest text-[#a28ab4]">
          Enjoy The Show
        </span>
      </div>
    </article>
  );
}

// ======================================================
// HALAMAN DETAIL E-TICKET
// ======================================================

export default function TicketDetailPage() {
  const params = useParams();
  const id = params.id;

  const [tickets, setTickets] = useState([]);
  const [concert, setConcert] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ====================================================
  // AMBIL SEMUA TIKET DALAM PESANAN YANG SAMA
  // ====================================================

  useEffect(() => {
    let mounted = true;

    async function loadTickets() {
      try {
        setLoading(true);
        setError("");

        // Ambil semua e-ticket milik pengguna.
        const response = await customerApi.getTickets();

        const allTickets = extractArray(response);

        if (!allTickets.length) {
          throw new Error("Belum ada data tiket yang tersedia.");
        }

        // Cari tiket berdasarkan ID tiket atau ID pesanan.
        const selectedTicket = allTickets.find((item) => {
          const ticketId = getTicketId(item);
          const orderId = getOrderId(item);

          return (
            String(ticketId) === String(id) ||
            String(orderId) === String(id) ||
            String(item?.booking_code || "") === String(id)
          );
        });

        if (!selectedTicket) {
          throw new Error(
            "Tiket tidak ditemukan atau bukan milik akun kamu."
          );
        }

        // Ambil identitas pesanan.
        const selectedOrderId = getOrderId(selectedTicket);

        const selectedBookingCode =
          selectedTicket?.booking_code ||
          selectedTicket?.bookingCode ||
          selectedTicket?.order?.booking_code ||
          null;

        // Ambil seluruh tiket yang berasal dari pesanan yang sama.
        const relatedTickets = allTickets.filter((item) => {
          const itemOrderId = getOrderId(item);

          const itemBookingCode =
            item?.booking_code ||
            item?.bookingCode ||
            item?.order?.booking_code ||
            null;

          if (selectedOrderId !== null && selectedOrderId !== undefined) {
            return String(itemOrderId) === String(selectedOrderId);
          }

          if (selectedBookingCode) {
            return String(itemBookingCode) === String(selectedBookingCode);
          }

          // Jika tidak tersedia ID pesanan, tampilkan tiket terpilih.
          return String(getTicketId(item)) === String(getTicketId(selectedTicket));
        });

        // Pastikan tiket terpilih tetap masuk ke hasil.
        const finalTickets = relatedTickets.length
          ? relatedTickets
          : [selectedTicket];

        if (!mounted) return;

        setTickets(finalTickets);

        // Ambil detail konser untuk melengkapi poster dan informasi acara.
        const concertId = getConcertId(selectedTicket);

        if (concertId && typeof customerApi.getConcertById === "function") {
          try {
            const concertResponse =
              await customerApi.getConcertById(concertId);

            const concertData = extractObject(concertResponse);

            if (mounted) {
              setConcert(concertData);
            }
          } catch (concertError) {
            console.error(
              "Gagal mengambil detail konser:",
              concertError
            );

            // Data tiket tetap ditampilkan walaupun detail konser gagal.
          }
        }
      } catch (err) {
        console.error("Gagal memuat tiket:", err);

        if (mounted) {
          setError(err.message || "Gagal memuat detail tiket.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    if (id) {
      loadTickets();
    }

    return () => {
      mounted = false;
    };
  }, [id]);

  // ====================================================
  // LOADING
  // ====================================================

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9fc]">
        <div className="flex flex-col items-center gap-4">
          <LoaderCircle
            size={38}
            className="animate-spin text-[#7541A6]"
          />

          <p className="text-sm font-medium text-slate-500">
            Menyiapkan E-Tiket...
          </p>
        </div>
      </div>
    );
  }

  // ====================================================
  // ERROR
  // ====================================================

  if (error || !tickets.length) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9fc] px-4">
        <div className="w-full max-w-md rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <AlertCircle
            size={28}
            className="mx-auto text-red-500"
          />

          <h2 className="mt-5 text-xl font-bold text-slate-800">
            Gagal Memuat Tiket
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {error || "Data tiket tidak ditemukan."}
          </p>

          <Link
            href="/customer/tickets"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#7541A6] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#60358b]"
          >
            <ArrowLeft size={16} />
            Kembali ke Tiket
          </Link>
        </div>
      </div>
    );
  }

  // ====================================================
  // TAMPILAN DETAIL
  // ====================================================

  return (
    <main className="min-h-screen bg-[#faf9fc] px-4 pb-16 pt-7 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">

        {/* NAVIGASI */}

        <div className="mb-8">
          <Link
            href="/customer/tickets"
            className="group inline-flex items-center gap-3 text-sm font-semibold text-slate-500 transition hover:text-[#7541A6]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white transition group-hover:border-purple-200 group-hover:bg-purple-50">
              <ArrowLeft size={18} />
            </span>

            Kembali ke Tiket Saya
          </Link>
        </div>

        {/* INFORMASI PESANAN */}

        <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-black text-[#352044] sm:text-2xl">
              Detail E-Ticket
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Berikut seluruh tiket yang terdapat dalam pesanan ini.
            </p>
          </div>

          <span className="inline-flex w-fit items-center rounded-full border border-purple-100 bg-purple-50 px-4 py-2 text-xs font-bold text-[#7541A6]">
            {tickets.length} Tiket
          </span>
        </div>

        {/* SEMUA TIKET DALAM PESANAN */}

        <div className="space-y-8">
          {tickets.map((ticket, index) => {
            const uniqueKey =
              getTicketId(ticket) ??
              getTicketCode(ticket) ??
              index;

            return (
              <div key={uniqueKey}>
                {tickets.length > 1 && (
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-extrabold text-[#7541A6]">
                      Tiket {index + 1} dari {tickets.length}
                    </p>

                    <span className="text-xs font-medium text-slate-400">
                      {getTicketCode(ticket)}
                    </span>
                  </div>
                )}

                <SingleTicketCard
                  ticket={ticket}
                  concert={concert}
                />
              </div>
            );
          })}
        </div>

        {/* KETERANGAN */}

        <p className="mt-6 text-center text-xs leading-6 text-slate-400">
          Setiap e-ticket memiliki QR Code dan nomor tiket yang berbeda.
          Simpan setiap tiket secara terpisah dan tunjukkan QR Code
          masing-masing saat proses check-in.
        </p>
      </div>
    </main>
  );
}
