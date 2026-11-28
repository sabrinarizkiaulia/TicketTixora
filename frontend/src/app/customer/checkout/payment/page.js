"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, CreditCard, ShieldCheck, LoaderCircle, AlertCircle,
  Ticket, Lock, CheckCircle2, ChevronRight,
} from "lucide-react";
import { customerApi } from "@/lib/api";
const CLIENT_KEY = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
const IS_PRODUCTION = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";

const SNAP_URL = IS_PRODUCTION
  ? "https://app.midtrans.com/snap/snap.js"
  : "https://app.sandbox.midtrans.com/snap/snap.js";

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0,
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
    if (window.snap) { setSnapReady(true); return; }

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
    if (!order || paying || !snapReady) return;

    try {
      setPaying(true);
      setError("");

      const result = await customerApi.createPayment(order.id, "bank_transfer");
      const paymentData = result.data || result;
      const snapToken = result.snap_token || paymentData.snap_token;

      if (!snapToken) throw new Error("Snap Token tidak ditemukan dari server.");

      window.snap.pay(snapToken, {
        onSuccess: () => router.push(`/customer/payment/success?order_id=${order.id}`),
        onPending: () => router.push(`/customer/payment/success?order_id=${order.id}`),
        onError: (res) => {
          console.error("Midtrans Error:", res);
          setError("Pembayaran gagal diproses. Silakan coba lagi.");
          setPaying(false);
        },
        onClose: () => setPaying(false),
      });
    } catch (err) {
      console.error("Payment Error Detail:", err);
      setError(err.message || "Gagal membuat transaksi pembayaran.");
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F5FA]">
        <div className="text-center">
          <LoaderCircle className="mx-auto mb-4 animate-spin text-[#7136A5]" size={38} />
          <p className="text-sm font-medium text-[#898294]">Memuat data pembayaran...</p>
        </div>
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F5FA] px-5">
        <div className="w-full max-w-md rounded-2xl border border-[#EDE8F2] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertCircle size={26} />
          </div>
          <h2 className="text-xl font-bold text-[#241332]">Pembayaran Gagal Dibuka</h2>
          <p className="mt-2 text-sm leading-6 text-[#898294]">{error}</p>
          <Link href="/customer/orders" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#241332] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#39204F]">
            <ArrowLeft size={16} /> Kembali ke Pesanan
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F5FA] font-sans pb-16">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-12">

        {/* TOP NAVIGATION */}
        <div className="mb-9">
          <button onClick={() => router.back()} className="group inline-flex items-center gap-2 text-sm font-medium text-[#81778E] transition hover:text-[#7136A5]">
            <ArrowLeft size={17} className="transition group-hover:-translate-x-1" /> Kembali
          </button>
        </div>

        {/* PAGE HEADER */}
        <div className="mb-10">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-1.5 w-8 rounded-full bg-[#7136A5]" />
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#9B78B9]">Checkout</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#241332] sm:text-4xl">Selesaikan pembayaran</h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-[#898294] sm:text-base">Periksa kembali pesananmu sebelum melanjutkan ke pembayaran.</p>
        </div>

        {/* MAIN CONTENT */}
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_390px]">

          {/* LEFT CONTENT */}
          <div className="space-y-6">
            {/* ORDER CARD */}
            <section className="overflow-hidden rounded-2xl border border-[#EBE5F0] bg-white shadow-[0_4px_20px_rgba(36,19,50,0.035)]">
              <div className="flex items-center justify-between border-b border-[#F0ECF4] px-6 py-5">
                <div>
                  <p className="text-xs font-medium text-[#958AA1]">Pesanan kamu</p>
                  <h2 className="mt-1 text-base font-bold text-[#241332]">Detail booking</h2>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3ECF9] text-[#7136A5]"><Ticket size={19} /></div>
              </div>
              <div className="p-6 sm:p-7">
                <div className="flex gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#F3ECF9] text-[#7136A5]"><Ticket size={26} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#A49AAF]">Kode Booking</p>
                    <p className="mt-1.5 break-all text-lg font-bold tracking-tight text-[#241332] sm:text-xl">{order.booking_code}</p>
                    <p className="mt-2 text-sm font-medium text-[#81778E]">{order.concert_title}</p>
                  </div>
                </div>
                <div className="mt-6 flex items-center gap-2 rounded-xl bg-[#F8F6FA] px-4 py-3">
                  <CheckCircle2 size={16} className="shrink-0 text-[#7136A5]" />
                  <p className="text-xs font-medium text-[#81778E]">Pesanan berhasil dibuat dan siap untuk dibayar.</p>
                </div>
              </div>
            </section>

            {/* PAYMENT SECURITY */}
            <section className="rounded-2xl border border-[#E8E1EF] bg-[#F1EBF7] p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#7136A5] shadow-sm"><ShieldCheck size={22} /></div>
                <div>
                  <h3 className="text-sm font-bold text-[#352344]">Pembayaran aman & terpercaya</h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#81778E]">Transaksi pembayaran diproses melalui Midtrans. Pastikan detail pesanan dan nominal sudah sesuai sebelum melanjutkan.</p>
                </div>
              </div>
            </section>

            {/* PAYMENT METHOD INFO */}
            <section className="rounded-2xl border border-[#EBE5F0] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F8F6FA] text-[#7136A5]"><CreditCard size={21} /></div>
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-[#241332]">Metode pembayaran</h3>
                  <p className="mt-1 text-sm text-[#898294]">Berbagai metode pembayaran tersedia di Midtrans.</p>
                </div>
                <ChevronRight size={18} className="text-[#B0A6BB]" />
              </div>
            </section>
          </div>

          {/* RIGHT PAYMENT SUMMARY */}
          <aside className="h-fit lg:sticky lg:top-8">
            <section className="overflow-hidden rounded-2xl border border-[#EAE4EF] bg-white shadow-[0_10px_35px_rgba(36,19,50,0.055)]">
              {/* SUMMARY HEADER */}
              <div className="bg-[#241332] px-6 py-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#C69AE8]"><CreditCard size={19} /></div>
                  <div>
                    <p className="text-xs font-medium text-[#C4B2D4]">Checkout</p>
                    <h2 className="mt-0.5 text-base font-bold text-white">Ringkasan pembayaran</h2>
                  </div>
                </div>
              </div>

              {/* SUMMARY BODY */}
              <div className="p-6 sm:p-7">
                <div className="mb-6">
                  <p className="text-xs font-medium text-[#94899F]">Total yang harus dibayar</p>
                  <div className="mt-2 text-3xl font-bold tracking-tight text-[#7136A5] sm:text-[34px]">{formatRupiah(order.total_amount)}</div>
                  <p className="mt-1.5 text-xs text-[#A29AAF]">Total pembayaran untuk pesanan ini</p>
                </div>

                <div className="mb-6 border-t border-dashed border-[#E8E2EE]" />

                {error && (
                  <div className="mb-5 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={18} className="shrink-0" />
                    <div>
                      <p className="font-bold">Gagal memproses</p>
                      <p className="mt-1 leading-5">{error}</p>
                    </div>
                  </div>
                )}

                <button
                  onClick={handlePayment}
                  disabled={paying || !snapReady}
                  className="group flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#7136A5] px-5 py-4 text-sm font-bold text-white transition-all duration-200 hover:bg-[#5D2D88] hover:shadow-lg hover:shadow-[#7136A5]/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#C9BED4] disabled:shadow-none"
                >
                  {paying ? (
                    <><LoaderCircle size={18} className="animate-spin" /> Memproses pembayaran</>
                  ) : !snapReady ? (
                    <><LoaderCircle size={18} className="animate-spin" /> Menyiapkan pembayaran</>
                  ) : (
                    <><Lock size={16} /> Bayar Sekarang</>
                  )}
                </button>

                <div className="mt-5 flex items-center justify-center gap-2">
                  <Lock size={13} className="text-[#A69AB3]" />
                  <span className="text-[11px] font-medium text-[#A69AB3]">Secure Checkout by Midtrans</span>
                </div>
              </div>
            </section>

            <div className="mt-4 flex items-start gap-2.5 px-2">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#8E71AB]" />
              <p className="text-[11px] leading-5 text-[#9890A3]">Data transaksi dan pembayaranmu diproses melalui sistem pembayaran yang aman.</p>
            </div>
          </aside>
        </div>

        {/* BOTTOM NOTE */}
        <div className="mt-10 border-t border-[#EAE5EF] pt-6">
          <p className="text-center text-xs text-[#A29AAF]">
            TicketTixora <span className="mx-2">·</span> Your concert experience starts here.
          </p>
        </div>
      </div>
    </div>
  );
}