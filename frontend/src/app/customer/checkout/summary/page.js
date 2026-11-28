
"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  MapPin,
  Ticket,
  LoaderCircle,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { customerApi } from "@/lib/api";
function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function CheckoutSummaryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadOrder() {
      try {
        if (!orderId) {
          throw new Error("ID pesanan tidak ditemukan.");
        }

        const result = await customerApi.getOrderDetail(orderId);

        if (!mounted) return;

        const data = result.data || result;

        if (data.status !== "PENDING") {
          throw new Error(
            `Pesanan tidak dapat dilanjutkan. Status: ${data.status}`
          );
        }

        setOrder(data);
      } catch (err) {
        if (mounted) {
          setError(err.message || "Gagal mengambil ringkasan pesanan.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadOrder();

    return () => {
      mounted = false;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoaderCircle className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl px-5 pb-10 pt-24 lg:pt-10">
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
          <AlertCircle className="mx-auto mb-3 text-red-500" size={32} />
          <h2 className="font-bold text-slate-900">
            Ringkasan tidak tersedia
          </h2>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <Link
            href="/customer/orders"
            className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
          >
            Kembali ke Pesanan
          </Link>
        </div>
      </div>
    );
  }

  const items = order.items || [];

  return (
    <div className="mx-auto max-w-[900px] px-5 pb-12 pt-20 sm:px-8 lg:px-10 lg:pt-10">
      <button
        type="button"
        onClick={() =>
          router.push(
            `/customer/checkout/payment-method?order_id=${order.id}`
          )
        }
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600"
      >
        <ArrowLeft size={17} />
        Kembali ke Metode Pembayaran
      </button>

      <div className="mb-8">
        <p className="text-sm font-medium text-blue-600">Checkout</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Konfirmasi Pesanan
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Periksa kembali informasi pesanan sebelum membayar.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold text-slate-900">
                Informasi Pesanan
              </h2>

              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                Menunggu Pembayaran
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-400">Kode Booking</p>
                <p className="mt-1 break-all text-sm font-semibold text-slate-800">
                  {order.booking_code}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Tanggal Pemesanan</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatDate(order.created_at)}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-bold text-slate-900">
              Informasi Konser
            </h2>

            <h3 className="mt-4 text-lg font-bold text-slate-900">
              {order.concert_title}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {order.artist || "-"}
            </p>

            <div className="mt-4 space-y-2 text-sm text-slate-500">
              <p className="flex items-center gap-2">
                <CalendarDays size={16} />
                {formatDate(order.event_date)}
              </p>

              <p className="flex items-center gap-2">
                <MapPin size={16} />
                {order.venue || order.location || "-"}
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-bold text-slate-900">
              Rincian Tiket
            </h2>

            <div className="mt-4 space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 rounded-xl bg-slate-50 p-4"
                >
                  <div className="flex gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                      <Ticket size={20} />
                    </div>

                    <div>
                      <p className="font-semibold text-slate-800">
                        {item.category_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.quantity} tiket ×{" "}
                        {formatRupiah(item.unit_price)}
                      </p>
                    </div>
                  </div>

                  <p className="whitespace-nowrap text-sm font-bold text-slate-800">
                    {formatRupiah(item.subtotal)}
                  </p>
                </div>
              ))}

              {items.length === 0 && (
                <p className="text-sm text-slate-500">
                  Detail item pesanan tidak tersedia.
                </p>
              )}
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-8">
          <h2 className="font-bold text-slate-900">
            Total Pembayaran
          </h2>

          <div className="my-5 border-t border-slate-100" />

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-slate-500">
              Total Pesanan
            </span>
            <span className="text-xl font-bold text-blue-600">
              {formatRupiah(order.total_amount)}
            </span>
          </div>

          <div className="mt-5 rounded-xl bg-emerald-50 p-4">
            <div className="flex gap-2 text-emerald-700">
              <ShieldCheck size={18} className="shrink-0" />
              <p className="text-xs leading-5">
                Pembayaran diproses dengan aman melalui Midtrans.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              router.push(
                `/customer/checkout/payment?order_id=${order.id}`
              )
            }
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Lanjut Bayar
            <ArrowRight size={17} />
          </button>
        </aside>
      </div>
    </div>
  );
}
