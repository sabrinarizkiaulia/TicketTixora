"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, CalendarDays, MapPin, Ticket, Minus, Plus,
  LoaderCircle, AlertCircle, ShoppingBag, Music2, ArrowRight,
  ShieldCheck, CheckCircle2, Info
} from "lucide-react";
import { customerApi } from "@/lib/api";function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function getConcertData(response) {
  const data = response?.data ?? response;
  return data?.concert ?? data;
}

function getCategoryList(response) {
  const data = response?.data ?? response;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.categories)) return data.categories;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getAvailableQuota(category) {
  if (category.available_quota !== undefined) {
    return Math.max(0, Number(category.available_quota) || 0);
  }
  const quota = Number(category.quota) || 0;
  const sold = Number(category.sold_tickets) || 0;
  const pending = Number(category.pending_tickets) || 0;
  return Math.max(0, quota - sold - pending);
}

export default function CustomerBookingPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const concertId = params.id;
  const categoryId = searchParams.get("category");

  const [concert, setConcert] = useState(null);
  const [category, setCategory] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!concertId || !categoryId) {
      setError("Parameter konser atau kategori tidak valid.");
      setLoading(false);
      return;
    }

    let active = true;
    async function loadBookingData() {
      try {
        const [concertResponse, categoryResponse] = await Promise.all([
          customerApi.getConcertDetail(concertId),
          customerApi.getTicketCategories(concertId),
        ]);

        if (!active) return;

        const concertData = getConcertData(concertResponse);
        const categories = getCategoryList(categoryResponse);
        const selectedCategory = categories.find((item) => String(item.id) === String(categoryId));

        if (!concertData) throw new Error("Data konser tidak ditemukan.");
        if (!selectedCategory) throw new Error("Kategori tiket tidak ditemukan.");
        if (getAvailableQuota(selectedCategory) <= 0) throw new Error("Tiket untuk kategori ini sudah habis.");

        setConcert(concertData);
        setCategory(selectedCategory);
      } catch (err) {
        if (active) setError(err.message || "Gagal mengambil data booking.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBookingData();
    return () => { active = false; };
  }, [concertId, categoryId]);

  const availableQuota = category ? getAvailableQuota(category) : 0;
  const maxQuantity = Math.min(5, availableQuota);
  const price = Number(category?.price) || 0;
  const total = price * quantity;

  const handleBooking = async () => {
    if (!concert || !category) return;
    if (quantity < 1 || quantity > availableQuota) {
      setError("Jumlah tiket melebihi kuota yang tersedia.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await customerApi.createOrder({
        concert_id: Number(concertId),
        ticket_category_id: Number(categoryId),
        quantity: Number(quantity),
      });

      const data = response?.data ?? response;
      const orderId = data?.id ?? data?.order_id ?? data?.order?.id;

      if (!orderId) {
        throw new Error(response?.message || "Pesanan berhasil, tetapi ID pesanan tidak ditemukan.");
      }

      router.push(`/customer/checkout/payment?order_id=${orderId}`);
    } catch (err) {
      setError(err.message || "Gagal membuat pesanan.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-[#F7F6FA]"><LoaderCircle className="animate-spin text-[#7136A5]" size={40} /></div>;

  if (error && (!concert || !category)) {
    return (
      <div className="mx-auto max-w-3xl px-5 pb-10 pt-24 lg:pt-10 bg-[#F7F6FA] min-h-screen">
        <div className="rounded-3xl border border-red-100 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500"><AlertCircle size={26} /></div>
          <h2 className="text-lg font-bold text-slate-900">Booking tidak dapat dibuka</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">{error}</p>
          <Link href={`/customer/events/${concertId}`} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#241332] px-6 py-3 text-sm font-semibold text-white shadow-lg">
            <ArrowLeft size={16} /> Kembali ke Detail Konser
          </Link>
        </div>
      </div>
    );
  }

  if (!concert || !category) return null;

  return (
    <div className="min-h-screen bg-[#F7F6FA] font-sans pb-20">
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        
        {/* HEADER */}
        <div className="mb-8">
          <Link href={`/customer/events/${concertId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-[#7136A5]">
            <ArrowLeft size={17} /> Kembali ke Detail Konser
          </Link>
          <h1 className="mt-4 text-3xl font-black text-[#241332]">Konfirmasi Pesanan</h1>
          <p className="mt-1 text-sm text-slate-500">Periksa kembali detail pesananmu sebelum melanjutkan pembayaran.</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          
          {/* KIRI: Info Konser & Jumlah Tiket */}
          <div className="space-y-6">
            
            {/* INFO KONSER */}
            <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
              <div className="relative h-48 w-full bg-[#241332]">
                {concert.image_url ? (
                  <img src={concert.image_url} alt={concert.title} className="h-full w-full object-cover opacity-80" />
                ) : (
                  <div className="flex h-full items-center justify-center"><Music2 size={50} className="text-white/20" /></div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F0518] to-transparent" />
                <div className="absolute bottom-4 left-6 right-6">
                  <h2 className="text-2xl font-black text-white">{concert.title}</h2>
                  <p className="text-sm text-slate-200 mt-1">{concert.artist || "Artis belum ditentukan"}</p>
                </div>
              </div>
              <div className="p-6 flex flex-wrap gap-6 text-sm font-medium text-slate-600 bg-white">
                <span className="inline-flex items-center gap-2"><CalendarDays size={18} className="text-[#7136A5]" /> {formatDate(concert.event_date)}</span>
                <span className="inline-flex items-center gap-2"><MapPin size={18} className="text-[#7136A5]" /> {concert.venue || concert.location || "-"}</span>
              </div>
            </div>

            {/* KATEGORI TIKET */}
            <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7136A5]/10 text-[#7136A5]"><Ticket size={20} /></div>
                <div>
                  <h2 className="font-bold text-[#241332]">Kategori Tiket</h2>
                  <p className="text-xs text-slate-500">Kategori yang kamu pilih</p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#7136A5]/30 bg-[#F7F6FA] p-5">
                <div className="flex flex-col sm:flex-row justify-between gap-4 sm:items-center">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#7136A5]">{category.name}</p>
                    <p className="mt-2 text-2xl font-black text-[#241332]">{formatRupiah(price)}</p>
                    <p className="mt-1 text-xs text-slate-500">per tiket</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 border border-emerald-200 flex items-center gap-2">
                    <CheckCircle2 size={16} /> Tersedia {availableQuota} tiket
                  </div>
                </div>
                {category.description && <p className="mt-4 border-t border-slate-200/60 pt-4 text-sm text-slate-600">{category.description}</p>}
              </div>
            </div>

            {/* JUMLAH TIKET */}
            <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-bold text-[#241332]">Jumlah Tiket</h2>
                  <p className="text-xs text-slate-500 mt-1">Maksimal pembelian 5 tiket dalam satu pesanan.</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between gap-4 bg-[#F7F6FA] p-4 rounded-2xl border border-slate-100">
                <div>
                  <p className="font-bold text-[#241332]">{category.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{formatRupiah(price)} / tiket</p>
                </div>
                <div className="flex items-center gap-4">
                  <button onClick={() => setQuantity(q => Math.max(1, q - 1))} disabled={quantity <= 1} className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-600 transition hover:border-[#7136A5] hover:text-[#7136A5] disabled:opacity-30 shadow-sm"><Minus size={17} /></button>
                  <span className="w-6 text-center text-xl font-black text-[#241332]">{quantity}</span>
                  <button onClick={() => setQuantity(q => Math.min(maxQuantity, q + 1))} disabled={quantity >= maxQuantity} className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-600 transition hover:border-[#7136A5] hover:text-[#7136A5] disabled:opacity-30 shadow-sm"><Plus size={17} /></button>
                </div>
              </div>
            </div>

          </div>

          {/* KANAN: Ringkasan Pesanan (Sticky) */}
          <aside className="h-fit lg:sticky lg:top-8">
            <div className="rounded-3xl bg-white shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
              <div className="bg-[#241332] px-6 py-5">
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                  <ShoppingBag size={20} className="text-[#A875D4]" /> Ringkasan Pesanan
                </h2>
              </div>

              <div className="p-6">
                <div className="space-y-4 text-sm">
                  <div className="flex justify-between gap-3 text-slate-500"><span>Kategori tiket</span><span className="font-bold text-[#241332]">{category.name}</span></div>
                  <div className="flex justify-between gap-3 text-slate-500"><span>Harga tiket</span><span className="font-semibold text-[#241332]">{formatRupiah(price)}</span></div>
                  <div className="flex justify-between gap-3 text-slate-500"><span>Jumlah tiket</span><span className="font-semibold text-[#241332]">{quantity} tiket</span></div>
                </div>

                <div className="my-5 border-t border-slate-100" />

                <div className="flex items-end justify-between gap-3 mb-6">
                  <span className="font-bold text-slate-500">Total Pembayaran</span>
                  <span className="text-2xl font-black text-[#7136A5]">{formatRupiah(total)}</span>
                </div>

                {error && <div className="mb-4 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={17} className="shrink-0" />{error}</div>}

                <button onClick={handleBooking} disabled={submitting || quantity > availableQuota} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7136A5] px-5 py-4 text-sm font-black text-white shadow-lg shadow-[#7136A5]/30 transition-all hover:bg-[#5A2D80] disabled:opacity-50 disabled:cursor-not-allowed">
                  {submitting ? <><LoaderCircle size={18} className="animate-spin" /> Memproses...</> : <>Lanjut ke Pembayaran <ArrowRight size={17} /></>}
                </button>

                <div className="mt-5 flex items-start gap-2 rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <ShieldCheck size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed text-slate-500">Pembayaran diproses secara aman. Tiket akan langsung dikirim setelah pembayaran berhasil.</p>
                </div>
              </div>
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
}