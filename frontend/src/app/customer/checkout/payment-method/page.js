"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CreditCard,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  Ticket,
} from "lucide-react";
import { customerApi } from "@/lib/api";
const CLIENT_KEY = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
const IS_PRODUCTION = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";
const SNAP_URL = IS_PRODUCTION
  ? "https://app.midtrans.com/snap/snap.js"
  : "https://app.sandbox.midtrans.com/snap/snap.js";

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export default function CustomerPaymentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [snapReady, setSnapReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadOrder() {
      try {
        if (!orderId) throw new Error("ID pesanan tidak ditemukan.");
        if (!CLIENT_KEY) throw new Error("Midtrans Client Key belum diatur di .env.local.");

        const result = await customerApi.getOrderDetail(orderId);
        if (!mounted) return;

        const data = result.data || result;
        if (data.status !== "PENDING") {
          throw new Error(`Pesanan tidak dapat dibayar. Status saat ini: ${data.status}`);
        }
        setOrder(data);
      } catch (err) {
        if (mounted) setError(err.message || "Gagal memuat data pembayaran.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadOrder();
    return () => { mounted = false; };
  }, [orderId]);

  useEffect(() => {
    if (!CLIENT_KEY) return;

    if (window.snap) {
      setSnapReady(true);
      return;
    }

    const script = document.createElement("script");
    script.id = "midtrans-snap";
    script.src = SNAP_URL;
    script.setAttribute("data-client-key", CLIENT_KEY);
    script.async = true;
    script.onload = () => setSnapReady(true);
    script.onerror = () => setError("Gagal memuat Midtrans Snap. Periksa koneksi internet.");

    document.body.appendChild(script);
  }, []);

  async function handlePayment() {
    if (!order || paying) return;
    if (!window.snap || !snapReady) {
      setError("Midtrans belum siap. Silakan tunggu sebentar.");
      return;
    }

    try {
      setPaying(true);
      setError("");

      // 1. Minta Backend untuk membuat transaksi Midtrans
      // Karena di Backend kamu wajib mengirim payment_method, kita isi dengan 'bank_transfer'
      // Nanti user tetap bisa memilih metode lain di dalam popup Midtrans.
      const result = await customerApi.createPayment(order.id, "bank_transfer");
      
      const paymentData = result.data || result;
      const snapToken = result.snap_token || paymentData.snap_token;

      if (!snapToken) {
        throw new Error("Snap Token tidak ditemukan dari server Backend.");
      }

      // 2. Buka Popup Midtrans
      window.snap.pay(snapToken, {
        onSuccess: function (result) {
          // Redirect ke halaman sukses
          router.push(`/customer/checkout/payment/success?order_id=${order.id}`);
        },
        onPending: function (result) {
          router.push(`/customer/checktout/payment/success?order_id=${order.id}`);
        },
        onError: function (result) {
          console.error("Midtrans Error:", result);
          setError("Pembayaran gagal. Silakan coba lagi.");
          setPaying(false);
        },
        onClose: function () {
          setPaying(false);
        },
      });
    } catch (err) {
      setError(err.message || "Gagal membuat transaksi pembayaran.");
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8ff]">
        <LoaderCircle className="animate-spin text-purple-600" size={32} />
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="mx-auto max-w-xl px-5 pb-10 pt-24 lg:pt-10">
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto mb-3 text-red-500" size={32} />
          <h2 className="font-bold text-slate-900">Pembayaran tidak dapat dibuka</h2>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <Link
            href="/customer/orders"
            className="mt-5 inline-flex rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white hover:bg-purple-700"
          >
            Kembali ke Pesanan
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[750px] px-5 pb-12 pt-20 sm:px-8 lg:px-10 lg:pt-10">
      <button
        type="button"
        onClick={() => router.push(`/customer/checkout/summary?order_id=${order.id}`)}
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-purple-600"
      >
        <ArrowLeft size={17} /> Kembali ke Ringkasan
      </button>

      <div className="mb-8">
        <p className="text-sm font-medium text-purple-600">Payment Gateway</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Pembayaran Pesanan</h1>
        <p className="mt-2 text-sm text-slate-500">Selesaikan pembayaran melalui Midtrans.</p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-purple-700 to-fuchsia-700 p-6 text-white sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
              <CreditCard size={22} />
            </div>
            <div>
              <p className="text-sm text-purple-100">Total Pembayaran</p>
              <h2 className="mt-1 text-2xl font-bold">{formatRupiah(order.total_amount)}</h2>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <Ticket size={21} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400">Kode Booking</p>
              <p className="mt-1 break-all font-bold text-slate-900">{order.booking_code}</p>
              <p className="mt-2 text-sm text-slate-500">{order.concert_title}</p>
            </div>
          </div>

          <div className="my-6 border-t border-slate-100" />

          <div className="rounded-2xl bg-slate-50 p-4">
            <div className="flex gap-3">
              <ShieldCheck className="shrink-0 text-emerald-600" size={21} />
              <div>
                <p className="text-sm font-semibold text-slate-800">Pembayaran Aman</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Kamu akan diarahkan ke popup Midtrans untuk memilih metode pembayaran yang tersedia.
                </p>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-5 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={19} className="shrink-0" />
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handlePayment}
            disabled={paying || !snapReady}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-purple-600/20 transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            {paying ? (
              <><LoaderCircle size={19} className="animate-spin" /> Memproses...</>
            ) : !snapReady ? (
              <><LoaderCircle size={19} className="animate-spin" /> Memuat Midtrans...</>
            ) : (
              <><CreditCard size={19} /> Bayar Sekarang</>
            )}
          </button>

          <p className="mt-4 text-center text-xs text-slate-400">
            Jangan tutup halaman sebelum proses pembayaran selesai.
          </p>
        </div>
      </div>
    </div>
  );
}