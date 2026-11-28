"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, 
  CalendarDays, 
  MapPin, 
  CreditCard, 
  Ticket, 
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  LoaderCircle,
  QrCode
} from "lucide-react";
import { customerApi } from "@/lib/api";import { QRCodeCanvas } from "qrcode.react"; // Import Library QR Code

const rupiah = (value) =>
  Number(value || 0).toLocaleString("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  });

const dateFormat = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  });
};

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
      setOrder(response?.data || null);
    } catch (err) {
      setError(err.message || "Gagal mengambil detail pesanan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadOrder();
  }, [id]);

  const handleCancel = async () => {
    if (!window.confirm("Yakin ingin membatalkan pesanan ini?")) return;

    try {
      setCancelling(true);
      await customerApi.cancelOrder(id);
      await loadOrder();
      alert("Pesanan berhasil dibatalkan.");
    } catch (err) {
      alert(err.message || "Pesanan gagal dibatalkan.");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <div className="flex min-h-[50vh] items-center justify-center"><LoaderCircle className="animate-spin text-[#7541A6]" size={36} /></div>;
  if (error) return <div className="mx-auto max-w-4xl rounded-xl border border-red-200 bg-red-50 p-5 text-red-600 font-semibold">{error}</div>;
  if (!order) return <div className="mx-auto max-w-4xl p-6 text-slate-500">Pesanan tidak ditemukan.</div>;

  const items = order.items || [];
  const tickets = order.tickets || [];
  const status = String(order.status || "").toUpperCase();

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <Link href="/customer/orders" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#7541A6] transition">
        <ArrowLeft size={16} /> Kembali ke Pesanan
      </Link>

      <div>
        <h1 className="text-3xl font-black text-slate-900">Detail Pesanan</h1>
        <p className="mt-2 text-sm text-slate-500">Rincian transaksi dan E-Tiket kamu.</p>
      </div>

      {/* INFORMASI UTAMA */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Kode Booking</p>
            <h2 className="mt-1 text-xl font-black text-[#7541A6]">{order.booking_code}</h2>
          </div>
          
          {status === "PAID" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-1.5 text-sm font-bold text-emerald-700 border border-emerald-200">
              <CheckCircle2 size={16} /> Lunas
            </span>
          )}
          {status === "PENDING" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-4 py-1.5 text-sm font-bold text-amber-700 border border-amber-200">
              <Clock size={16} /> Menunggu Pembayaran
            </span>
          )}
          {(status === "CANCELLED" || status === "EXPIRED") && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-4 py-1.5 text-sm font-bold text-red-700 border border-red-200">
              <XCircle size={16} /> {status === "CANCELLED" ? "Dibatalkan" : "Kedaluwarsa"}
            </span>
          )}
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Nama Konser</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{order.concert_title}</p>
            <p className="text-sm font-medium text-slate-500">{order.artist || "-"}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Total Tagihan</p>
            <p className="mt-1 text-xl font-black text-[#7541A6]">{rupiah(order.total_amount)}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <CalendarDays size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase">Tanggal Konser</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">{dateFormat(order.event_date)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <MapPin size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase">Lokasi</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">{order.venue || "-"}, {order.location || "-"}</p>
            </div>
          </div>
        </div>
      </section>

      {/* E-TIKET DENGAN BARCODE (QR CODE) */}
      {tickets.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-6">
            <ShieldCheck size={20} className="text-emerald-500" /> E-Tiket Kamu
          </h2>
          
          <div className="grid gap-6 sm:grid-cols-2">
            {tickets.map((ticket) => (
              <div key={ticket.id} className="relative flex flex-col items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-6 shadow-sm">
                {/* Efek Sobekan Tiket Fisik */}
                <div className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-white border-r border-slate-200" />
                <div className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-white border-l border-slate-200" />
                
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-1">Kode Tiket</p>
                <p className="font-black text-slate-900 tracking-wider text-lg mb-4">{ticket.ticket_code}</p>
                
                {/* Gambar QR Code Asli menggunakan qrcode.react */}
                <div className="rounded-2xl bg-white p-4 shadow-md border border-slate-100">
                  <QRCodeCanvas
                    value={ticket.qr_token || ticket.ticket_code || "TIXORA-TICKET"}
                    size={180}
                    level={"H"}
                    includeMargin={true}
                  />
                </div>
                
                <div className="mt-5 flex items-center gap-2 bg-[#7541A6]/10 px-3 py-1.5 rounded-lg">
                  <QrCode size={16} className="text-[#7541A6]" />
                  <p className="text-xs font-bold text-[#7541A6]">Tunjukkan QR ke Panitia</p>
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-500">
                  Status: <span className="text-emerald-600 font-black uppercase">{ticket.status}</span>
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TOMBOL AKSI JIKA PENDING */}
      {status === "PENDING" && (
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href={`/customer/checkout/payment?order_id=${order.id}`}
            className="flex-1 rounded-xl bg-[#7541A6] px-5 py-3.5 text-center text-sm font-bold text-white shadow-lg shadow-[#7541A6]/30 transition hover:bg-[#5A2D80]"
          >
            Lanjutkan Pembayaran
          </Link>
          <button
            onClick={handleCancel}
            disabled={cancelling}
            className="rounded-xl border border-red-200 bg-white px-5 py-3.5 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            {cancelling ? "Membatalkan..." : "Batalkan Pesanan"}
          </button>
        </div>
      )}
    </div>
  );
}