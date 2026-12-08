"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2, Clock, XCircle, Ticket, RefreshCw, 
  LoaderCircle, ArrowRight, Sparkles, ReceiptText, 
  ShieldCheck, ArrowLeft
} from "lucide-react";
import { customerApi } from "@/lib/api";

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const bookingCode = searchParams.get("order_id"); // Ini menerima TIX-xxxx

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 1. Cari ID Angka (46) dari Kode Pesanan (TIX-xxxx)
  const getRealOrderId = useCallback(async () => {
    if (!bookingCode) return null;
    if (/^\d+$/.test(bookingCode)) return bookingCode; // Jika sudah angka

    try {
      const res = await customerApi.getOrders();
      const ordersList = res.data || res || [];
      const found = ordersList.find((o) => String(o.booking_code) === String(bookingCode));
      return found ? found.id : null;
    } catch (err) {
      console.warn("Gagal mencari ID pesanan:", err);
      return null;
    }
  }, [bookingCode]);

  // 2. Fungsi Sinkronisasi ke Midtrans
  const syncPayment = useCallback(async (realId) => {
    if (!realId) return;
    try {
      await customerApi.syncPaymentStatus(realId);
    } catch (err) {
      console.warn("Sync ke Midtrans gagal:", err.message);
    }
  }, []);

  // 3. Load Data Pesanan
  const loadOrder = useCallback(async (autoSync = false) => {
    if (!bookingCode) {
      setError("ID pesanan tidak valid.");
      setLoading(false);
      return;
    }

    try {
      setError("");
      const realId = await getRealOrderId();
      
      if (!realId) {
        throw new Error("Pesanan tidak ditemukan di riwayat Anda.");
      }

      if (autoSync) {
        await syncPayment(realId);
      }

      const res = await customerApi.getOrderById(realId);
      const orderData = res.data || res;
      setOrder(orderData);
      setLoading(false);
    } catch (err) {
      setError(err.message || "Gagal mengambil informasi pembayaran.");
      setLoading(false);
    }
  }, [bookingCode, getRealOrderId, syncPayment]);

  // 4. Jalankan saat halaman pertama kali dibuka
  useEffect(() => {
    loadOrder(true);
  }, [loadOrder]);

  // 5. Auto refresh jika statusnya masih PENDING
  useEffect(() => {
    let interval;
    if (order?.status === "PENDING") {
      interval = setInterval(() => {
        loadOrder(true);
      }, 4000);
    }
    return () => clearInterval(interval);
  }, [order?.status, loadOrder]);

  if (loading && !order) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F3F8]">
        <div className="text-center">
          <LoaderCircle className="mx-auto animate-spin text-[#7136A5]" size={40} />
          <p className="mt-4 text-sm font-semibold text-slate-500">Memverifikasi pembayaran...</p>
        </div>
      </main>
    );
  }

  if (error && !order) {
    return (
      <main className="mx-auto max-w-xl px-5 pt-32 text-center">
        <XCircle className="mx-auto mb-4 h-16 w-16 text-red-500" />
        <h1 className="text-2xl font-black text-[#241332]">Pesanan Tidak Ditemukan</h1>
        <p className="mt-2 text-slate-500">{error}</p>
        <Link href="/customer/pesanan" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#7136A5] px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#5A2D80]">
          Kembali ke Pesanan
        </Link>
      </main>
    );
  }

  const isPaid = order?.status === "PAID";
  const isPending = order?.status === "PENDING";
  const isCancelled = ["CANCELLED", "EXPIRED"].includes(order?.status);

  return (
    <main className="min-h-screen bg-[#F5F3F8] px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <div className="overflow-hidden rounded-3xl border border-[#EAE5F0] bg-white shadow-xl shadow-[#7136A5]/5">
          
          <div className={`relative px-6 py-10 text-center sm:px-10 ${isPaid ? "bg-emerald-50" : isPending ? "bg-amber-50" : "bg-red-50"}`}>
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full shadow-lg relative">
              {isPaid && (
                <>
                  <div className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-20" />
                  <div className="relative flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500">
                    <CheckCircle2 className="h-12 w-12 text-white" />
                  </div>
                </>
              )}
              {isPending && (
                <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500">
                  <Clock className="h-12 w-12 text-white animate-pulse" />
                </div>
              )}
              {isCancelled && (
                <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-red-400 to-rose-500">
                  <XCircle className="h-12 w-12 text-white" />
                </div>
              )}
            </div>

            <h1 className="mt-6 text-2xl font-extrabold text-[#241332]">
              {isPaid ? "Pembayaran Berhasil!" : isPending ? "Memproses Pembayaran" : "Pembayaran Dibatalkan"}
            </h1>
            
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              {isPaid 
                ? "Terima kasih! Pembayaran kamu sudah dikonfirmasi. E-tiket konser sudah tersedia di bawah."
                : isPending 
                ? "Sistem sedang memverifikasi pembayaran Anda ke Midtrans. Halaman ini akan otomatis diperbarui."
                : "Pesanan ini telah dibatalkan atau kedaluwarsa. Silakan buat pesanan baru."}
            </p>

            {isPaid && (
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" /> Transaksi Sukses
              </div>
            )}
          </div>

          <div className="px-6 pb-8 sm:px-10">
            <div className="mt-6 rounded-2xl border border-[#EAE5F0] bg-[#F8F5FA] p-5">
              <div className="mb-4 flex items-center gap-2">
                <ReceiptText className="h-4 w-4 text-[#7136A5]" />
                <span className="text-sm font-bold text-[#241332]">Detail Pesanan</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500">Kode Pesanan</span>
                <span className="rounded-md bg-white px-2.5 py-1 text-sm font-bold text-[#241332] ring-1 ring-slate-200">
                  {order?.booking_code || `#${order?.id}`}
                </span>
              </div>
              <div className="my-4 border-t border-dashed border-[#E5DDEB]" />
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500">Total Pembayaran</span>
                <span className="text-lg font-black text-[#241332]">
                  {formatRupiah(order?.total_amount)}
                </span>
              </div>
            </div>

            {isPaid && order?.tickets && order.tickets.length > 0 && (
              <div className="mt-7">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100">
                    <Ticket className="h-4 w-4 text-emerald-600" />
                  </div>
                  <h2 className="font-bold text-[#241332]">E-Tiket Kamu</h2>
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <ShieldCheck className="h-3 w-3" /> Terverifikasi
                  </span>
                </div>
                <div className="space-y-3">
                  {order.tickets.map((ticket, index) => (
                    <div key={ticket.id || index} className="relative overflow-hidden rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-4">
                      <div className="absolute top-0 left-0 h-full w-1 bg-gradient-to-b from-emerald-400 to-teal-500" />
                      <div className="pl-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase">
                            E-Tiket {index + 1}
                          </p>
                          <span className="rounded-full bg-emerald-200/70 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            {ticket.status || "VALID"}
                          </span>
                        </div>
                        <p className="mt-2 break-all font-mono text-base font-bold tracking-wider text-[#241332]">
                          {ticket.ticket_code}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8 space-y-3">
              {isPaid ? (
                <Link href="/customer/tickets" className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#7136A5] px-5 py-4 text-sm font-bold text-white shadow-lg transition hover:bg-[#5A2D80]">
                  <Ticket size={18} /> Lihat Semua E-Tiket <ArrowRight size={16} className="group-hover:translate-x-1" />
                </Link>
              ) : isPending ? (
                <button onClick={() => loadOrder(true)} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-amber-200/50 transition hover:from-amber-600 hover:to-orange-600">
                  <RefreshCw size={18} className="group-hover:rotate-180 transition-transform" /> Cek Status Manual
                </button>
              ) : (
                <Link href="/customer/pesanan" className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#EAE5F0] bg-white px-5 py-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                  Kembali ke Pesanan
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-[#F5F3F8]">
        <LoaderCircle className="animate-spin text-[#7136A5]" size={40} />
      </div>
    }>
      <PaymentSuccessContent />
    </Suspense>
  );
}