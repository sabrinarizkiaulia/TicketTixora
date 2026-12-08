"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  XCircle,
  Ticket,
  RefreshCw,
  LoaderCircle,
  ArrowRight,
  Sparkles,
  ReceiptText,
  ShieldCheck,
  CalendarDays,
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
  const orderId = searchParams.get("order_id");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadOrder = useCallback(async () => {
    if (!orderId || !/^\d+$/.test(orderId)) {
      setError("ID pesanan tidak valid.");
      setLoading(false);
      return;
    }

    try {
      setError("");

      // PERBAIKAN: Menggunakan getOrderById, dan menggunakan variabel 'res'
      const res = await customerApi.getOrderById(orderId);
      const orderData = res.data || res;

      setOrder(orderData);
      setLoading(false);
    } catch (err) {
      setError(err.message || "Gagal mengambil informasi pembayaran.");
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    let timeout;

    setLoading(true);
    setAttempt(0);
    setOrder(null);
    setError("");

    const checkPayment = async (currentAttempt) => {
      if (!orderId || !/^\d+$/.test(orderId)) {
        setError("ID pesanan tidak valid.");
        setLoading(false);
        return;
      }

      try {
        // PERBAIKAN: Menggunakan getOrderById
        const response = await customerApi.getOrderById(orderId);
        const orderData = response.data || response;

        setOrder(orderData);
        setError("");
        setLoading(false);

        // Periksa ulang jika pembayaran masih pending.
        if (
          orderData.status === "PENDING" &&
          currentAttempt < 15
        ) {
          timeout = setTimeout(() => {
            setAttempt(currentAttempt + 1);
          }, 4000);
        }
      } catch (err) {
        setError(err.message || "Gagal mengambil informasi pembayaran.");
        setLoading(false);
      }
    };

    checkPayment(attempt);

    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [orderId, attempt, refreshKey]);

  const handleRefresh = () => {
    setLoading(true);
    setError("");
    setAttempt(0);
    setRefreshKey((prev) => prev + 1);
  };

  if (loading && !order) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F5F3F8] px-5">
        <div className="pointer-events-none absolute -top-32 -right-32 h-72 w-72 rounded-full bg-[#7136A5]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-32 h-72 w-72 rounded-full bg-[#7136A5]/10 blur-3xl" />

        <div className="relative text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-white shadow-lg shadow-[#7136A5]/10">
            <LoaderCircle className="h-10 w-10 animate-spin text-[#7136A5]" />
          </div>
          <h2 className="mt-6 text-lg font-bold text-[#241332]">
            Memeriksa pembayaran
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Mohon tunggu, kami sedang memeriksa status pesanan kamu.
          </p>
        </div>
      </main>
    );
  }

  if (error && !order) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F5F3F8] px-5">
        <div className="pointer-events-none absolute -top-32 -right-32 h-72 w-72 rounded-full bg-red-200/40 blur-3xl" />

        <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#EAE5F0] bg-white p-8 text-center shadow-xl shadow-red-100/50">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-red-50">
            <XCircle className="h-12 w-12 text-red-500" />
          </div>
          <h2 className="mt-6 text-xl font-bold text-[#241332]">
            Pesanan tidak dapat ditemukan
          </h2>
          <p className="mt-2 text-sm text-slate-500">{error}</p>

          <Link
            href="/customer/orders"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#7136A5] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#7136A5]/20 transition hover:bg-[#5A2D80]"
          >
            Lihat Pesanan
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
    );
  }

  const isPaid = order?.status === "PAID";
  const isPending = order?.status === "PENDING";
  const isCancelled = order?.status === "CANCELLED";
  const isExpired = order?.status === "EXPIRED";

  const tickets = order?.tickets || [];
  const items = order?.items || [];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#F5F3F8] px-4 py-12">
      {/* Background ornaments */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className={`absolute -top-40 -right-40 h-96 w-96 rounded-full blur-3xl ${
            isPaid
              ? "bg-emerald-200/40"
              : isPending
              ? "bg-amber-200/40"
              : "bg-red-200/30"
          }`}
        />
        <div
          className={`absolute -bottom-40 -left-40 h-96 w-96 rounded-full blur-3xl ${
            isPaid
              ? "bg-teal-200/40"
              : isPending
              ? "bg-orange-200/40"
              : "bg-rose-200/30"
          }`}
        />
      </div>

      <div className="relative mx-auto max-w-2xl">
        <div className="overflow-hidden rounded-3xl border border-[#EAE5F0] bg-white shadow-[0_20px_50px_-20px_rgba(36,19,50,0.15)]">

          {/* STATUS PEMBAYARAN */}
          <div
            className={`relative px-6 pt-10 pb-8 text-center sm:px-10 ${
              isPaid
                ? "bg-gradient-to-br from-emerald-50 via-white to-teal-50"
                : isPending
                ? "bg-gradient-to-br from-amber-50 via-white to-orange-50"
                : "bg-gradient-to-br from-red-50 via-white to-rose-50"
            }`}
          >
            {isPaid && (
              <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" />
                Transaksi Sukses
              </div>
            )}

            <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
              <div
                className={`absolute inset-0 animate-ping rounded-full opacity-20 ${
                  isPaid
                    ? "bg-emerald-400"
                    : isPending
                    ? "bg-amber-400"
                    : "bg-red-400"
                }`}
              />
              <div
                className={`relative flex h-24 w-24 items-center justify-center rounded-full shadow-lg ${
                  isPaid
                    ? "bg-gradient-to-br from-emerald-400 to-teal-500 shadow-emerald-200"
                    : isPending
                    ? "bg-gradient-to-br from-amber-400 to-orange-500 shadow-amber-200"
                    : "bg-gradient-to-br from-red-400 to-rose-500 shadow-red-200"
                }`}
              >
                {isPaid ? (
                  <CheckCircle2 className="h-12 w-12 text-white" />
                ) : isPending ? (
                  <Clock className="h-12 w-12 text-white" />
                ) : (
                  <XCircle className="h-12 w-12 text-white" />
                )}
              </div>
            </div>

            <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-[#241332] sm:text-3xl">
              {isPaid
                ? "Pembayaran Berhasil!"
                : isPending
                ? "Pembayaran Sedang Diproses"
                : isCancelled
                ? "Pembayaran Dibatalkan"
                : isExpired
                ? "Waktu Pembayaran Habis"
                : "Status Pesanan"}
            </h1>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
              {isPaid
                ? "Terima kasih! Pembayaran kamu sudah dikonfirmasi. E-tiket konser sudah tersedia."
                : isPending
                ? "Kami belum menerima konfirmasi pembayaran. Halaman ini akan memeriksa status pesanan secara berkala."
                : isCancelled
                ? "Pesanan ini telah dibatalkan. Silakan lakukan pemesanan kembali jika masih ingin membeli tiket."
                : isExpired
                ? "Batas waktu pembayaran pesanan sudah berakhir. Silakan buat pesanan baru."
                : "Silakan periksa kembali detail pesanan kamu."}
            </p>
          </div>

          <div className="px-6 pb-8 sm:px-10">

            {/* DETAIL PESANAN */}
            <div className="rounded-2xl border border-[#EAE5F0] bg-[#F8F5FA] p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7136A5]/10">
                  <ReceiptText className="h-4 w-4 text-[#7136A5]" />
                </div>
                <span className="text-sm font-bold text-[#241332]">
                  Detail Pesanan
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500">
                  Kode Pesanan
                </span>
                <span className="rounded-md bg-white px-2.5 py-1 text-right text-sm font-bold text-[#241332] ring-1 ring-slate-200">
                  {order?.booking_code || `#${order?.id}`}
                </span>
              </div>

              <div className="my-4 border-t border-dashed border-[#E5DDEB]" />

              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500">
                  Total Pembayaran
                </span>
                <span className="text-right text-lg font-extrabold text-[#241332]">
                  {formatRupiah(order?.total_amount)}
                </span>
              </div>

              <div className="my-4 border-t border-dashed border-[#E5DDEB]" />

              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500">
                  Status Pesanan
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    isPaid
                      ? "bg-emerald-100 text-emerald-700"
                      : isPending
                      ? "bg-amber-100 text-amber-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isPaid
                        ? "bg-emerald-500"
                        : isPending
                        ? "bg-amber-500"
                        : "bg-red-500"
                    }`}
                  />
                  {order?.status}
                </span>
              </div>
            </div>

            {/* DETAIL TIKET */}
            {items.length > 0 && (
              <div className="mt-7">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7136A5]/10">
                    <CalendarDays className="h-4 w-4 text-[#7136A5]" />
                  </div>
                  <h2 className="font-bold text-[#241332]">
                    Detail Tiket
                  </h2>
                </div>

                <div className="space-y-3">
                  {items.map((item, index) => (
                    <div
                      key={item.id || index}
                      className="group flex items-center justify-between gap-4 rounded-xl border border-[#EAE5F0] bg-white p-4 transition hover:border-[#B99BD2] hover:shadow-md hover:shadow-[#7136A5]/5"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-600 transition group-hover:bg-[#7136A5]/10 group-hover:text-[#7136A5]">
                          {item.quantity}x
                        </div>
                        <div>
                          <p className="font-semibold text-[#241332]">
                            {item.category_name || "Tiket Konser"}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.quantity} tiket
                          </p>
                        </div>
                      </div>

                      <p className="text-sm font-semibold text-[#241332]">
                        {formatRupiah(item.subtotal)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* E-TIKET */}
            {isPaid && tickets.length > 0 && (
              <div className="mt-7">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100">
                    <Ticket className="h-4 w-4 text-emerald-600" />
                  </div>
                  <h2 className="font-bold text-[#241332]">
                    E-Tiket Kamu
                  </h2>
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <ShieldCheck className="h-3 w-3" />
                    Terverifikasi
                  </span>
                </div>

                <div className="space-y-3">
                  {tickets.map((ticket, index) => (
                    <div
                      key={ticket.id || index}
                      className="relative overflow-hidden rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-4"
                    >
                      {/* perforated edge decoration */}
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

            {/* TOMBOL AKSI */}
            <div className="mt-8 space-y-3">

              {isPaid && (
                <Link
                  href="/customer/tickets"
                  className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#7136A5] px-5 py-3.5 text-sm font-bold text-white shadow-[0_10px_25px_rgba(113,54,165,0.28)] transition hover:-translate-y-0.5 hover:bg-[#5A2D80]"
                >
                  Lihat Semua E-Tiket
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              )}

              {isPending && (
                <>
                  <button
                    onClick={handleRefresh}
                    className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-amber-200 transition hover:from-amber-600 hover:to-orange-600 hover:shadow-amber-300"
                  >
                    <RefreshCw className="h-4 w-4 transition-transform group-hover:rotate-180" />
                    Periksa Status Pembayaran
                  </button>

                  <p className="text-center text-xs text-slate-400">
                    Pemeriksaan otomatis setiap 4 detik.
                    {attempt >= 15 && " Pemeriksaan otomatis telah berhenti."}
                  </p>
                </>
              )}

              {!isPaid && (
                <Link
                  href="/customer/orders"
                  className="flex w-full items-center justify-center rounded-xl border border-[#EAE5F0] bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-[#B99BD2] hover:bg-slate-50"
                >
                  Kembali ke Pesanan
                </Link>
              )}

            </div>
          </div>
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
          <Sparkles className="h-3 w-3" />
          TicketTixora - Your Concert, Your Moment.
        </p>
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F3F8]">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg shadow-[#7136A5]/10">
            <LoaderCircle className="h-8 w-8 animate-spin text-[#7136A5]" />
          </div>
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}