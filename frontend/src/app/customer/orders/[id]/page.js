"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, CalendarDays, MapPin, CreditCard, Ticket, ShieldCheck,
  CheckCircle2, Clock, XCircle, LoaderCircle, Download, User, Mail,
  ReceiptText, Music2, Armchair, ScanLine, TicketCheck, AlertCircle,
  Image as ImageIcon, Sparkles,
} from "lucide-react";
import { customerApi, apiRequest, API_BASE } from "@/lib/api";
import { QRCodeCanvas } from "qrcode.react";

// ============================================
// HELPER
// ============================================
const rupiah = (value) =>
  Number(value || 0).toLocaleString("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
};

const formatTime = (value) => {
  if (!value) return "";
  return String(value).slice(0, 5);
};

// ============================================
// POSTER URL
// ============================================
const getPosterUrl = (image) => {
  if (!image || typeof image !== "string") return "";
  const imagePath = image.trim();
  if (!imagePath) return "";
  if (/^https?:\/\//i.test(imagePath)) return imagePath;

  const backendOrigin = API_BASE.replace(/\/api\/?$/i, "");
  if (imagePath.startsWith("/uploads") || imagePath.startsWith("uploads")) {
    return `${backendOrigin}/${imagePath.replace(/^\/+/, "")}`;
  }
  return `${backendOrigin}/uploads/${imagePath.replace(/^\/+/, "")}`;
};

// ============================================
// KOMPONEN POSTER
// ============================================
function ConcertPoster({ src, title, className = "", rawImageName }) {
  const [imageError, setImageError] = useState(false);
  useEffect(() => { setImageError(false); }, [src]);

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#f0ebf4] to-[#e8e0ef] ${className}`}>
      {src && !imageError ? (
        <img
          src={src}
          alt={`Poster ${title}`}
          className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
          onError={() => setImageError(true)}
          loading="lazy"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-[#9b83aa]">
          <ImageIcon size={40} strokeWidth={1.5} />
          <span className="text-center text-[10px] font-bold uppercase tracking-widest leading-tight">Poster Tidak Tersedia</span>
          <span className="text-[9px] text-red-500 break-all px-2 text-center mt-2 border border-red-200 bg-red-50 rounded p-1">
            Nama File BE: {rawImageName || "KOSONG/TIDAK ADA"}
          </span>
        </div>
      )}
    </div>
  );
}

// ============================================
// HALAMAN DETAIL PESANAN
// ============================================
export default function OrderDetailPage() {
  const params = useParams();
  const id = params.id;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = async () => {
    try {
      const response = await customerApi.getOrderDetail(id);
      const orderData = response?.data || response;
      setOrder(orderData);
      setError("");
    } catch (err) {
      setError(err.message || "Gagal mengambil detail pesanan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (id) loadOrder(); }, [id]);

  const handleCancel = async () => {
    if (!window.confirm("Yakin ingin membatalkan pesanan ini?")) return;
    try {
      setCancelling(true);
      await apiRequest(`/orders/${encodeURIComponent(id)}/cancel`, { method: "PATCH" });
      await loadOrder();
      alert("Pesanan berhasil dibatalkan.");
    } catch (err) {
      alert(err.message || "Pesanan gagal dibatalkan.");
    } finally {
      setCancelling(false);
    }
  };

  const handleDownloadQR = (ticketCode) => {
    const canvas = document.getElementById(`qr-${ticketCode}`);
    if (canvas) {
      const pngUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = pngUrl;
      link.download = `Tiket-${ticketCode}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-[#faf9fc]">
        <div className="flex flex-col items-center gap-4">
          <LoaderCircle size={38} className="animate-spin text-[#7541A6]" />
          <p className="text-sm font-medium text-slate-500">Menyiapkan detail pesanan...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#faf9fc] px-4">
        <div className="w-full max-w-md rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <AlertCircle size={28} className="mx-auto text-red-500" />
          <h2 className="mt-5 text-xl font-bold text-slate-800">Gagal Memuat</h2>
          <p className="mt-2 text-sm text-slate-500">{error || "Pesanan tidak ditemukan"}</p>
          <button onClick={() => { setLoading(true); loadOrder(); }} className="mt-6 rounded-xl bg-[#7541A6] px-6 py-3 text-sm font-bold text-white">
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const items = order.items || [];
  const tickets = order.tickets || [];
  const payment = order.payment || {};

  const status = String(order.status || "").toUpperCase();
  const eventTitle = order.concert_title || order.title || order.concert?.title || "Konser Musik";
  const artist = order.artist || order.artist_name || order.concert?.artist || "Live Music";
  const venue = order.venue || order.venue_name || order.concert?.venue || "-";
  const location = order.location || order.city || order.concert?.location || "";

  const rawImageField = 
    order.concert_poster || order.poster_url || order.image_url || order.poster || 
    order.image || order.concert_image ||
    (order.concert && (order.concert.poster || order.concert.image || order.concert.image_url)) ||
    (items.length > 0 && items[0].poster) || 
    (items.length > 0 && items[0].image) ||
    "";

  const poster = getPosterUrl(rawImageField);

  const totalTickets = items.reduce((total, item) => total + Number(item.quantity || 0), 0);
  const paymentMethod = payment.payment_type || payment.provider || order.payment_method || "Belum tersedia";

  const getOrderStatus = (s) => {
    if (s === "PAID") return { label: "Pembayaran Berhasil", icon: CheckCircle2, style: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    if (s === "PENDING") return { label: "Menunggu Pembayaran", icon: Clock, style: "bg-amber-50 text-amber-700 border-amber-200" };
    if (s === "CANCELLED") return { label: "Pesanan Dibatalkan", icon: XCircle, style: "bg-red-50 text-red-600 border-red-200" };
    return { label: "Pesanan Kedaluwarsa", icon: XCircle, style: "bg-slate-100 text-slate-600 border-slate-200" };
  };
  const statusInfo = getOrderStatus(status);
  const StatusIcon = statusInfo.icon;

  return (
    <main className="min-h-screen bg-[#faf9fc] px-4 pb-16 pt-7 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        
        {/* HEADER NAVIGASI */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <Link href="/customer/orders" className="group inline-flex items-center gap-3 text-sm font-semibold text-slate-500 hover:text-[#7541A6] transition">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white group-hover:border-purple-200 group-hover:bg-purple-50 transition">
              <ArrowLeft size={18} />
            </span> 
            Kembali ke Pesanan
          </Link>
          <div className={`inline-flex w-fit items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold shadow-sm ${statusInfo.style}`}>
            <StatusIcon size={16} /> {statusInfo.label}
          </div>
        </div>

        {/* E-TICKET UTAMA (PENGGANTI BOOKING REFERENCE) */}
        {tickets.length > 0 && (
          <section className="mb-10">
            <div className="mb-5">
               <h2 className="text-2xl font-black text-[#291b35] sm:text-3xl">E-Tiket Kamu</h2>
               <p className="mt-2 text-sm text-slate-500">Simpan QR Code dan tunjukkan kepada petugas saat masuk.</p>
            </div>

            <div className="space-y-8">
              {tickets.map((ticket) => {
                const ticketCategory = ticket.category_name || ticket.ticket_category || ticket.category || "Tiket Konser";
                const ticketCode = ticket.ticket_code || `TIX-${ticket.id}`;

                return (
                  <article
                    key={ticket.id || ticketCode}
                    className="group relative overflow-hidden rounded-[2rem] border border-[#e7dfed] bg-white shadow-[0_8px_30px_rgba(40,20,60,0.06)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_20px_50px_rgba(117,65,166,0.15)]"
                  >
                    {/* Efek Goyang/Glow di Header */}
                    <div className="relative overflow-hidden bg-gradient-to-r from-[#2b1b39] via-[#3d2a4d] to-[#2b1b39] px-6 py-6 text-white sm:px-8">
                      {/* Animasi kilauan */}
                      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent group-hover:animate-[shimmer_1.5s_infinite]" />
                      
                      <div className="relative flex items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <Music2 size={18} className="text-[#e8c77e] animate-pulse" />
                            <span className="text-sm font-black tracking-[0.18em]">TICKETTIXORA</span>
                          </div>
                          <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.2em] text-purple-200">Official Digital Concert Ticket</p>
                          <h3 className="mt-1 text-xl font-black sm:text-2xl">{eventTitle}</h3>
                          <p className="mt-1 text-sm font-semibold text-[#e8c77e]">{artist}</p>
                        </div>
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#e8c77e]/30 bg-[#e8c77e]/10 text-[#e8c77e] shadow-[0_0_15px_rgba(232,199,126,0.3)]">
                          <Ticket size={22} />
                        </div>
                      </div>
                    </div>

                    {/* BODY TIKET */}
                    <div className="grid lg:grid-cols-[1fr_260px]">
                      
                      {/* KIRI: POSTER & INFO */}
                      <div className="min-w-0 p-6 sm:p-8">
                        <div className="grid gap-6 sm:grid-cols-[180px_1fr]">
                          {/* Poster */}
                          <ConcertPoster 
                            src={poster} 
                            title={eventTitle} 
                            className="h-56 w-full sm:h-full rounded-xl shadow-inner" 
                            rawImageName={rawImageField} 
                          />
                          
                          {/* Info */}
                          <div className="flex flex-col justify-center">
                            <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#9b7bb5]">Ticket Information</span>
                            
                            <div className="mt-5 space-y-4">
                              <div className="flex items-start gap-3">
                                <CalendarDays size={18} className="mt-0.5 shrink-0 text-[#7541A6]" />
                                <div>
                                  <p className="text-[10px] font-semibold text-slate-400 uppercase">Tanggal & Waktu</p>
                                  <p className="mt-1 text-sm font-bold text-slate-800">
                                    {formatDate(order.event_date)} {order.event_time ? `• ${formatTime(order.event_time)} WIB` : ""}
                                  </p>
                                </div>
                              </div>
                              
                              <div className="flex items-start gap-3">
                                <MapPin size={18} className="mt-0.5 shrink-0 text-[#7541A6]" />
                                <div>
                                  <p className="text-[10px] font-semibold text-slate-400 uppercase">Lokasi</p>
                                  <p className="mt-1 text-sm font-bold text-slate-800 leading-snug">
                                    {venue} {location ? `, ${location}` : ""}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-start gap-3">
                                <Armchair size={18} className="mt-0.5 shrink-0 text-[#7541A6]" />
                                <div>
                                  <p className="text-[10px] font-semibold text-slate-400 uppercase">Kategori</p>
                                  <p className="mt-1 text-sm font-bold text-slate-800">{ticketCategory}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* GARIS SOBEK */}
                        <div className="my-8 relative border-t-2 border-dashed border-[#e9e2ef]">
                           <div className="absolute -left-10 -top-3 h-6 w-6 rounded-full bg-[#faf9fc] border-r-2 border-[#e9e2ef]"></div>
                           <div className="absolute -right-10 -top-3 h-6 w-6 rounded-full bg-[#faf9fc] border-l-2 border-[#e9e2ef]"></div>
                        </div>

                        {/* NOMOR TIKET */}
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div>
                            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-400">Ticket Number</p>
                            <p className="mt-1.5 break-all font-mono text-lg font-black tracking-wider text-[#352044]">{ticketCode}</p>
                          </div>
                          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-2 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 shadow-sm border border-emerald-100">
                            <CheckCircle2 size={14} /> {ticket.status || "VALID"}
                          </span>
                        </div>
                      </div>

                      {/* KANAN: QR CODE */}
                      <div className="relative flex flex-col items-center justify-center border-t border-[#e9e2ef] bg-gradient-to-b from-[#faf8fc] to-white p-6 lg:border-l lg:border-t-0">
                        <div className="mb-5 text-center">
                          <div className="mb-2 flex items-center justify-center gap-1.5 text-[#7541A6]">
                            <ScanLine size={16} />
                            <span className="text-[10px] font-extrabold uppercase tracking-[0.2em]">Scan To Enter</span>
                          </div>
                        </div>
                        
                        <div className="rounded-2xl border border-[#e9e2ef] bg-white p-3 shadow-lg transition-transform duration-300 group-hover:scale-105">
                          <QRCodeCanvas
                            id={`qr-${ticketCode}`}
                            value={ticket.qr_token || ticket.ticket_code || "TIXORA-TICKET"}
                            size={160}
                            level="H"
                            includeMargin={true}
                          />
                        </div>
                        
                        <button
                          onClick={() => handleDownloadQR(ticketCode)}
                          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#7541A6] px-5 py-3 text-xs font-extrabold text-white shadow-md transition hover:bg-[#60358b] hover:shadow-lg active:scale-95"
                        >
                          <Download size={16} /> Simpan QR
                        </button>
                      </div>

                    </div>

                    {/* FOOTER TIKET */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee8f3] bg-[#faf9fc] px-6 py-4 sm:px-8">
                      <div className="flex items-center gap-2">
                        <ShieldCheck size={15} className="text-[#7541A6]" />
                        <span className="text-[10px] font-bold text-slate-500">Tiket Resmi TicketTixora</span>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#a28ab4]">Enjoy The Show</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* JIKA BELUM ADA TIKET */}
        {tickets.length === 0 && status === "PAID" && (
          <section className="mb-10 rounded-3xl border border-purple-100 bg-white px-6 py-10 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-50 text-[#7541A6]">
              <Ticket size={30} />
            </div>
            <h3 className="mt-5 text-lg font-black text-[#291b35]">Tiket Sedang Diproses</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              Pembayaran kamu sudah berhasil. E-Tiket akan muncul di halaman ini setelah tiket berhasil diterbitkan.
            </p>
          </section>
        )}

        {/* RINCIAN PEMBAYARAN (Bawah) */}
        <section className="mb-10 overflow-hidden rounded-3xl border border-[#e9e2ef] bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5 sm:px-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-[#7541A6]"><ReceiptText size={20} /></div>
            <div><h2 className="font-black text-[#291b35]">Rincian Pembayaran</h2><p className="mt-1 text-xs text-slate-400">Ringkasan transaksi kamu</p></div>
          </div>
          <div className="p-6 sm:p-8">
            <div className="mb-6 grid gap-5 sm:grid-cols-2 rounded-2xl bg-[#faf9fc] p-5 border border-slate-100">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-[#7541A6]"><CreditCard size={18} /></div>
                <div><p className="text-xs text-slate-400">Metode Pembayaran</p><p className="mt-0.5 text-sm font-bold capitalize text-slate-800">{paymentMethod.replaceAll("_", " ")}</p></div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-[#7541A6]"><Clock size={18} /></div>
                <div><p className="text-xs text-slate-400">Waktu Pemesanan</p><p className="mt-0.5 text-sm font-bold text-slate-800">{formatDate(order.created_at)}</p></div>
              </div>
            </div>
            <div className="space-y-4">
              {items.length > 0 ? items.map((item, index) => {
                  const categoryName = item.category_name || item.ticket_category || "Tiket Konser";
                  const quantity = Number(item.quantity || 0);
                  const subtotal = item.subtotal !== undefined && item.subtotal !== null ? item.subtotal : Number(item.unit_price || item.price || 0) * quantity;
                  return (
                    <div key={item.id || index} className="flex items-center justify-between gap-4">
                      <div><p className="text-sm font-bold text-slate-700">{categoryName}</p><p className="mt-1 text-xs text-slate-400">{quantity} Tiket {item.unit_price !== undefined ? `• ${rupiah(item.unit_price)} / tiket` : ""}</p></div>
                      <p className="text-sm font-bold text-slate-800">{rupiah(subtotal)}</p>
                    </div>
                  );
                }) : (
                <div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-600">Tiket Konser</span><span className="text-sm font-bold text-slate-800">{rupiah(order.total_amount)}</span></div>
              )}
            </div>
            <div className="mt-6 border-t border-dashed border-slate-200 pt-5">
              <div className="flex items-center justify-between gap-4">
                <div><p className="text-base font-extrabold text-[#291b35]">Total Pembayaran</p><p className="mt-1 text-xs text-slate-400">{status === "PAID" ? "Pembayaran telah diterima" : "Total transaksi pesanan"}</p></div>
                <p className="text-xl font-black text-[#7541A6] sm:text-2xl">{rupiah(order.total_amount)}</p>
              </div>
            </div>
          </div>
        </section>

        {/* INFORMASI PEMESAN */}
        <section className="mb-10 rounded-3xl border border-[#e9e2ef] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-[#7541A6]"><User size={20} /></div>
            <div><h2 className="font-black text-[#291b35]">Informasi Pemesan</h2><p className="mt-1 text-xs text-slate-400">Data pemilik transaksi</p></div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><p className="text-xs font-semibold text-slate-400">Nama Lengkap</p><p className="mt-2 text-sm font-bold text-slate-800">{order.customer_name || "-"}</p></div>
            <div><p className="text-xs font-semibold text-slate-400">Email</p><p className="mt-2 flex items-center gap-2 break-all text-sm font-bold text-slate-800"><Mail size={15} className="shrink-0 text-[#7541A6]" /> {order.customer_email || "-"}</p></div>
          </div>
        </section>

        {/* PEMBAYARAN PENDING */}
        {status === "PENDING" && (
          <section className="mb-8 rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-7">
            <div className="flex items-start gap-3">
              <Clock size={22} className="mt-0.5 shrink-0 text-amber-600" />
              <div><h3 className="font-black text-amber-900">Selesaikan Pembayaran</h3><p className="mt-1 text-sm leading-relaxed text-amber-800">Pesanan kamu masih menunggu pembayaran. Selesaikan pembayaran agar tiket konser bisa diterbitkan.</p></div>
            </div>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Link href={`/customer/checkout/payment?order_id=${order.id}`} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#7541A6] px-6 py-3.5 text-sm font-extrabold text-white hover:bg-[#60358b]"><CreditCard size={18} /> Lanjutkan Pembayaran</Link>
              <button onClick={handleCancel} disabled={cancelling} className="rounded-xl border border-red-200 bg-white px-6 py-3.5 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">{cancelling ? "Membatalkan..." : "Batalkan Pesanan"}</button>
            </div>
          </section>
        )}

        {/* FOOTER */}
        <footer className="border-t border-[#e9e3ee] pt-7 text-center">
          <div className="flex items-center justify-center gap-2"><Music2 size={17} className="text-[#7541A6]" /><span className="text-sm font-black tracking-wider text-[#7541A6]">TICKETTIXORA</span></div>
          <p className="mt-2 text-xs text-slate-400">Your concert, your memories.</p>
        </footer>
      </div>
    </main>
  );
}