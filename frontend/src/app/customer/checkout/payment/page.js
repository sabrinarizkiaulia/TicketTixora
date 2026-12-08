"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  CreditCard,
  LoaderCircle,
  AlertCircle,
  Wallet,
  Building2,
  QrCode,
  ChevronRight,
} from "lucide-react";
import { customerApi } from "@/lib/api";

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function PaymentCheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get("order_id");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isPaying, setIsPaying] = useState(false);
  
  // State untuk metode pembayaran
  const [paymentMethod, setPaymentMethod] = useState("qris");

  useEffect(() => {
    if (!orderId) {
      setError("ID Pesanan tidak ditemukan di URL.");
      setLoading(false);
      return;
    }

    async function fetchOrder() {
      try {
        const res = await customerApi.getOrderById(orderId);
        const data = res.data || res;
        
        if (!data || !data.id) {
          throw new Error("Data pesanan tidak ditemukan.");
        }

        // Cek jika pesanan sudah dibayar
        if (data.status === 'PAID') {
          router.replace(`/customer/checkout/success?order_id=${orderId}`);
          return;
        }

        setOrder(data);
      } catch (err) {
        setError(err.message || "Gagal mengambil data pesanan.");
      } finally {
        setLoading(false);
      }
    }
    fetchOrder();
  }, [orderId, router]);

  const handlePayment = async () => {
    if (!order) return;
    setIsPaying(true);
    setError("");

    try {
      // 1. Panggil API backend untuk mendapatkan Snap Token
      const response = await customerApi.createPayment({
        order_id: orderId,
        payment_method: paymentMethod,
      });

      // 2. Ambil token dan URL redirect dari response backend
      const snapToken = response.snap_token || response.data?.snap_token;
      const redirectUrl = response.redirect_url || response.data?.redirect_url;

      if (!snapToken) {
        throw new Error("Gagal mendapatkan token pembayaran dari server.");
      }

      // 3. Munculkan Pop-up Midtrans Snap
      if (typeof window !== "undefined" && window.snap) {
        window.snap.pay(snapToken, {
          onSuccess: function (result) {
            // Pembayaran sukses
            router.push(`/customer/checkout/payment?order_id=${orderId}`);
          },
          onPending: function (result) {
            // Pembayaran pending (misal: Virtual Account belum dibayar)
            router.push(`/customer/checkout/payment?order_id=${orderId}`);
          },
          onError: function (result) {
            // Pembayaran gagal
            setError("Pembayaran gagal. Silakan coba lagi.");
            setIsPaying(false);
          },
          onClose: function () {
            // User menutup pop-up tanpa menyelesaikan pembayaran
            setIsPaying(false);
          }
        });
      } else {
        // Fallback jika script Snap belum dimuat (redirect langsung ke halaman Midtrans)
        if (redirectUrl) {
          window.location.href = redirectUrl;
        } else {
          throw new Error("Sistem pembayaran belum siap. Muat ulang halaman.");
        }
      }
    } catch (err) {
      setError(err.message || "Gagal memproses pembayaran.");
      setIsPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F3F8]">
        <div className="text-center">
          <LoaderCircle className="mx-auto animate-spin text-[#7136A5]" size={40} />
          <p className="mt-4 text-sm font-semibold text-slate-500">Memuat data pesanan...</p>
        </div>
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="mx-auto min-h-screen max-w-xl px-5 pt-32 text-center">
        <AlertCircle className="mx-auto mb-4 h-16 w-16 text-red-500" />
        <h1 className="text-2xl font-black text-[#241332]">Gagal Memuat Pesanan</h1>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <Link href="/customer/pesanan" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#7136A5] px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#5A2D80]">
          <ArrowLeft size={16} /> Kembali ke Pesanan
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F3F8] pb-24 pt-20 font-sans lg:pt-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        
        {/* BREADCRUMB */}
        <nav className="mb-8 flex items-center gap-2 text-sm">
          <Link href="/customer/pesanan" className="inline-flex items-center gap-2 font-semibold text-slate-500 transition hover:text-[#7136A5]">
            <ArrowLeft size={16} /> Pesanan Saya
          </Link>
          <ChevronRight size={14} className="text-slate-300" />
          <span className="font-semibold text-[#241332]">Pembayaran</span>
        </nav>

        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black text-[#241332]">Selesaikan Pembayaran</h1>
          <p className="mt-2 text-sm text-slate-500">
            Pesanan <span className="font-bold text-[#7136A5]">#{order?.booking_code || orderId}</span> telah dibuat. Pilih metode dan selesaikan pembayaran.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          
          {/* KOLOM KIRI: METODE PEMBAYARAN */}
          <div className="space-y-6">
            <div className="rounded-3xl border border-[#EAE5F0] bg-white p-6 shadow-sm sm:p-8">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7136A5]/10 text-[#7136A5]">
                  <CreditCard size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-black text-[#241332]">Metode Pembayaran</h2>
                  <p className="text-xs text-slate-500">Pilih metode yang ingin digunakan</p>
                </div>
              </div>

              {/* LIST METODE PEMBAYARAN (Sesuai ALLOWED_PAYMENT_METHODS backend) */}
              <div className="space-y-3">
                {[
                  { id: "qris", label: "QRIS (Gopay, OVO, Dana, dll)", icon: QrCode, desc: "Scan QR dari aplikasi e-wallet" },
                  { id: "bank_transfer", label: "Virtual Account (Bank Transfer)", icon: Building2, desc: "BCA, Mandiri, BNI, BRI, dll" },
                  { id: "ewallet", label: "E-Wallet (Langsung)", icon: Wallet, desc: "Pembayaran via aplikasi e-wallet" },
                  { id: "credit_card", label: "Kartu Kredit / Debit", icon: CreditCard, desc: "Visa, Mastercard, JCB" }
                ].map((method) => (
                  <label
                    key={method.id}
                    onClick={() => setPaymentMethod(method.id)}
                    className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 transition-all ${
                      paymentMethod === method.id
                        ? "border-[#7136A5] bg-[#F8F3FC] shadow-sm"
                        : "border-[#EAE5F0] bg-white hover:border-[#B99BD2]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      value={method.id}
                      checked={paymentMethod === method.id}
                      onChange={() => setPaymentMethod(method.id)}
                      className="h-4 w-4 accent-[#7136A5]"
                    />
                    <div className="flex-1">
                      <p className="font-bold text-[#241332]">{method.label}</p>
                      <p className="text-xs text-slate-500">{method.desc}</p>
                    </div>
                    <method.icon size={24} className={paymentMethod === method.id ? "text-[#7136A5]" : "text-slate-300"} />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* KOLOM KANAN: RINGKASAN */}
          <aside className="h-fit lg:sticky lg:top-8">
            <div className="rounded-3xl border border-[#EAE5F0] bg-white p-6 shadow-xl shadow-[#7136A5]/5">
              <h2 className="mb-4 text-sm font-black text-[#241332]">Ringkasan Pembayaran</h2>
              
              <div className="mb-3 flex justify-between text-sm text-slate-500">
                <span>Event</span>
                <span className="text-right font-bold text-[#241332]">{order?.concert?.title || order?.concert_title || "Tiket Event"}</span>
              </div>
              <div className="mb-3 flex justify-between text-sm text-slate-500">
                <span>Kategori</span>
                <span className="text-right font-bold text-[#241332]">{order?.ticket_category?.name || order?.category_name || "Reguler"}</span>
              </div>
              <div className="mb-4 flex justify-between text-sm text-slate-500">
                <span>Jumlah</span>
                <span className="text-right font-bold text-[#241332]">{order?.quantity || order?.qty || 1} Tiket</span>
              </div>

              <div className="border-t border-dashed border-[#EAE5F0] pt-4 mb-6">
                <p className="text-xs font-semibold text-slate-500 mb-1">Total Tagihan</p>
                <p className="text-3xl font-black text-[#7136A5]">{formatRupiah(order?.total_amount || order?.total_price || 0)}</p>
                <p className="mt-1 text-[11px] text-slate-400">Termasuk biaya layanan (jika ada)</p>
              </div>

              {/* Pesan Error jika ada */}
              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <button
                onClick={handlePayment}
                disabled={isPaying}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7136A5] px-4 py-4 text-sm font-bold text-white shadow-[0_10px_25px_rgba(113,54,165,0.28)] transition hover:-translate-y-0.5 hover:bg-[#5A2D80] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
              >
                {isPaying ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" /> Memproses...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} /> Bayar Sekarang
                  </>
                )}
              </button>
              
              <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-400">
                <ShieldCheck size={14} className="text-emerald-500" />
                Pembayaran aman & terenkripsi
              </div>
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
}

export default function PaymentCheckoutPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-[#F5F3F8]">
        <LoaderCircle className="animate-spin text-[#7136A5]" size={40} />
      </div>
    }>
      <PaymentCheckoutContent />
    </Suspense>
  );
}