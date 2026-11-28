"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Ticket, ArrowRight, LoaderCircle } from "lucide-react";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  
  // Ambil parameter dari URL Midtrans
  const orderId = searchParams.get("order_id"); // Berisi Kode Booking (TIX-...)
  const transactionStatus = searchParams.get("transaction_status"); // settlement, capture, dll.

  // Anggap sukses jika dari Midtrans statusnya settlement atau capture
  const isSuccess = transactionStatus === "settlement" || transactionStatus === "capture";

  if (!isSuccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center text-slate-500">Status pembayaran tidak valid.</div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-lg">
        <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-xl text-center sm:p-12">
          
          {/* IKON BERHASIL */}
          <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
            <CheckCircle2 size={48} />
          </div>

          <h1 className="text-3xl font-black text-slate-900">
            Pembayaran Berhasil!
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-slate-500">
            Terima kasih! Pembayaran kamu telah berhasil kami terima. E-Tiket konser kamu sekarang sudah aktif dan siap digunakan.
          </p>

          {/* KODE BOOKING */}
          <div className="mt-8 rounded-2xl bg-slate-50 p-5 border border-slate-100">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Kode Booking
            </p>
            <p className="mt-1 text-lg font-black text-[#7541A6] break-all">
              {orderId || "-"}
            </p>
          </div>

          {/* TOMBOL AKSI */}
          <div className="mt-8 space-y-3">
            <Link
              href="/customer/tickets"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7541A6] px-5 py-4 text-sm font-bold text-white shadow-lg shadow-[#7541A6]/30 transition hover:bg-[#5A2D80]"
            >
              <Ticket size={18} />
              Lihat E-Tiket Saya
              <ArrowRight size={16} />
            </Link>
            
            <Link
              href="/customer/events"
              className="flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <LoaderCircle className="h-10 w-10 animate-spin text-[#7541A6]" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}