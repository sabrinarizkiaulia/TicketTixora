
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Wallet,
  ArrowLeft,
  Building,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  LoaderCircle,
  Banknote,
  Download,
  RefreshCw,
  X,
} from "lucide-react";
import { eoApi } from "@/lib/api";

const MIN_WITHDRAWAL = 10000;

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

function getStatus(status) {
  switch (String(status || "").toUpperCase()) {
    case "SUCCESS":
      return {
        label: "Berhasil",
        className: "bg-emerald-50 text-emerald-700",
        icon: CheckCircle2,
      };

    case "PENDING":
      return {
        label: "Menunggu",
        className: "bg-amber-50 text-amber-700",
        icon: Clock,
      };

    case "CANCELLED":
      return {
        label: "Dibatalkan",
        className: "bg-slate-100 text-slate-600",
        icon: XCircle,
      };

    case "REJECTED":
      return {
        label: "Ditolak",
        className: "bg-rose-50 text-rose-700",
        icon: XCircle,
      };

    default:
      return {
        label: status || "Tidak diketahui",
        className: "bg-slate-100 text-slate-600",
        icon: AlertCircle,
      };
  }
}

export default function EORevenuePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [bankAccount, setBankAccount] = useState(
    "BCA - 1234567890 a.n PT Musik Kita"
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setError("");

      const response = await eoApi.getRevenue();

      if (!response?.success || !response?.data) {
        throw new Error(
          response?.message || "Data pendapatan tidak ditemukan."
        );
      }

      setData(response.data);
    } catch (err) {
      console.error("Gagal mengambil pendapatan EO:", err);
      setError(err.message || "Gagal mengambil data pendapatan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleWithdraw = async (e) => {
    e.preventDefault();

    const amount = Number(withdrawAmount);
    const available = Number(
      data?.balance?.available_to_withdraw || 0
    );

    if (!Number.isFinite(amount) || amount < MIN_WITHDRAWAL) {
      alert("Minimal penarikan adalah Rp10.000.");
      return;
    }

    if (amount > available) {
      alert("Nominal penarikan melebihi saldo yang tersedia.");
      return;
    }

    if (!bankAccount.trim()) {
      alert("Informasi rekening tujuan wajib diisi.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await eoApi.requestWithdrawal({
        amount,
        bank_account: bankAccount.trim(),
      });

      if (!response?.success) {
        throw new Error(
          response?.message || "Pengajuan penarikan gagal."
        );
      }

      alert(
        response.message ||
          "Pengajuan penarikan berhasil dan menunggu persetujuan Admin."
      );

      setIsWithdrawModalOpen(false);
      setWithdrawAmount("");

      await loadData();
    } catch (err) {
      console.error("Gagal mengajukan penarikan:", err);
      alert(err.message || "Gagal mengajukan penarikan dana.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelWithdrawal = async (item) => {
    const confirmed = window.confirm(
      `Batalkan pengajuan penarikan sebesar ${formatRupiah(
        item.amount
      )}?\n\nSaldo akan tersedia kembali setelah pembatalan berhasil.`
    );

    if (!confirmed) return;

    setCancellingId(item.id);

    try {
      const response = await eoApi.cancelWithdrawal(item.id);

      if (!response?.success) {
        throw new Error(
          response?.message || "Pembatalan penarikan gagal."
        );
      }

      alert(response.message || "Pengajuan berhasil dibatalkan.");

      await loadData();
    } catch (err) {
      console.error("Gagal membatalkan penarikan:", err);
      alert(err.message || "Gagal membatalkan pengajuan.");
    } finally {
      setCancellingId(null);
    }
  };

  const balance = data?.balance || {};
  const history = data?.history || [];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9FB]">
        <LoaderCircle
          className="animate-spin text-[#C5A56B]"
          size={40}
        />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9FB] px-4">
        <div className="w-full max-w-md rounded-2xl border border-rose-100 bg-white p-8 text-center shadow-sm">
          <AlertCircle
            size={42}
            className="mx-auto mb-4 text-rose-500"
          />

          <h2 className="text-lg font-bold text-[#1A1025]">
            Gagal Memuat Pendapatan
          </h2>

          <p className="mt-2 text-sm text-slate-500">{error}</p>

          <button
            onClick={() => {
              setLoading(true);
              loadData();
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1A1025] px-5 py-3 text-sm font-semibold text-white hover:bg-[#30203D]"
          >
            <RefreshCw size={16} />
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9FB] pb-12 pt-20 lg:pt-8">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/organizer"
              className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#C5A56B]"
            >
              <ArrowLeft size={16} />
              Kembali ke Dashboard
            </Link>

            <h1 className="text-2xl font-bold text-[#1A1025]">
              Pendapatan & Pencairan
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Kelola hasil penjualan tiket dan pencairan dana Anda.
            </p>
          </div>

          <button
            onClick={loadData}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#E8E3ED] bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Perbarui Data
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            {error}
          </div>
        )}

        {/* SALDO TERSEDIA */}
        <div className="relative mb-8 overflow-hidden rounded-3xl bg-[#1A1025] p-8 shadow-xl shadow-[#1A1025]/10">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#C5A56B]/20 blur-3xl" />

          <div className="relative z-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-[#C5A56B]">
                Saldo Tersedia (Siap Ditarik)
              </p>

              <p className="mt-2 text-3xl font-bold text-white sm:text-4xl">
                {formatRupiah(balance.available_to_withdraw)}
              </p>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Clock size={14} />
                  Dalam Proses:
                  <strong className="text-white">
                    {formatRupiah(balance.pending_withdrawal)}
                  </strong>
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsWithdrawModalOpen(true)}
              disabled={
                Number(balance.available_to_withdraw || 0) <
                MIN_WITHDRAWAL
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[#C5A56B] px-6 py-3 text-sm font-bold text-[#1A1025] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#D8BC80] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Banknote size={18} />
              Tarik Dana
            </button>
          </div>
        </div>

        {/* RINCIAN PENDAPATAN */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E8E3ED] bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Total Pendapatan Kotor
            </p>

            <p className="mt-2 text-2xl font-bold text-[#1A1025]">
              {formatRupiah(balance.total_gross)}
            </p>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[#E8E3ED] bg-white p-6 shadow-sm">
            <div className="absolute right-0 top-0 rounded-bl-lg bg-rose-100 px-2 py-1 text-[10px] font-bold text-rose-600">
              Potongan Admin
            </div>

            <p className="text-sm text-slate-500">
              Komisi Platform (10%)
            </p>

            <p className="mt-2 text-2xl font-bold text-rose-500">
              -{formatRupiah(balance.platform_fee)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#C5A56B]/40 bg-[#F9F6F0] p-6 shadow-sm">
            <p className="text-sm font-semibold text-[#A4864D]">
              Pendapatan Bersih (Net)
            </p>

            <p className="mt-2 text-2xl font-bold text-[#1A1025]">
              {formatRupiah(balance.total_net)}
            </p>
          </div>
        </div>

        {/* RIWAYAT PENCAIRAN */}
        <div className="overflow-hidden rounded-2xl border border-[#E8E3ED] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#E8E3ED] bg-[#FAF9FB] px-6 py-5">
            <div>
              <h2 className="text-lg font-bold text-[#1A1025]">
                Riwayat Pencairan
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Daftar pengajuan penarikan dana Anda.
              </p>
            </div>

            <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-500">
              {history.length} pencairan
            </span>
          </div>

          {history.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Wallet
                size={38}
                className="mx-auto mb-3 text-slate-300"
              />

              <p className="font-semibold text-[#1A1025]">
                Belum Ada Riwayat Pencairan
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Pengajuan penarikan dana akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="border-b border-[#E8E3ED] text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">
                      Tanggal
                    </th>
                    <th className="px-6 py-4 font-semibold">
                      Tujuan Transfer
                    </th>
                    <th className="px-6 py-4 font-semibold">
                      Jumlah
                    </th>
                    <th className="px-6 py-4 font-semibold">
                      Status
                    </th>
                    <th className="px-6 py-4 font-semibold">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E8E3ED]">
                  {history.map((item) => {
                    const status = getStatus(item.status);
                    const StatusIcon = status.icon;
                    const isPending =
                      String(item.status).toUpperCase() === "PENDING";

                    return (
                      <tr
                        key={item.id}
                        className="transition hover:bg-[#FAF9FB]"
                      >
                        <td className="px-6 py-4 text-slate-600">
                          {formatDate(item.created_at)}
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 font-medium text-[#1A1025]">
                            <Building
                              size={15}
                              className="shrink-0 text-slate-400"
                            />

                            {item.bank_account || "-"}
                          </div>

                          {item.rejection_reason && (
                            <p className="mt-1 text-xs text-rose-500">
                              {item.rejection_reason}
                            </p>
                          )}
                        </td>

                        <td className="px-6 py-4 font-bold text-[#1A1025]">
                          {formatRupiah(item.amount)}
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold ${status.className}`}
                          >
                            <StatusIcon size={14} />
                            {status.label}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          {isPending ? (
                            <button
                              onClick={() =>
                                handleCancelWithdrawal(item)
                              }
                              disabled={cancellingId === item.id}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                            >
                              {cancellingId === item.id ? (
                                <LoaderCircle
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <XCircle size={14} />
                              )}

                              Batalkan
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              -
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* MODAL PENARIKAN */}
      {isWithdrawModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#1A1025] px-6 py-5">
              <h3 className="text-lg font-bold text-white">
                Tarik Dana Pendapatan
              </h3>

              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(false)}
                className="text-white/60 transition hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleWithdraw} className="p-6">
              <div className="mb-6 rounded-xl border border-[#E8E3ED] bg-[#FAF9FB] p-4">
                <p className="text-xs text-slate-500">
                  Saldo Tersedia
                </p>

                <p className="mt-1 text-xl font-bold text-[#C5A56B]">
                  {formatRupiah(balance.available_to_withdraw)}
                </p>
              </div>

              <label className="mb-2 block text-sm font-semibold text-[#1A1025]">
                Nominal Penarikan (Rp)
              </label>

              <input
                type="number"
                required
                min={MIN_WITHDRAWAL}
                max={Number(balance.available_to_withdraw || 0)}
                step="1000"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="Contoh: 500000"
                className="mb-1 w-full rounded-xl border border-[#E8E3ED] px-4 py-3 text-sm outline-none transition focus:border-[#C5A56B] focus:ring-1 focus:ring-[#C5A56B]"
              />

              <p className="mb-5 text-xs text-slate-400">
                Minimal Rp10.000. Maksimal sesuai saldo tersedia.
              </p>

              <label className="mb-2 block text-sm font-semibold text-[#1A1025]">
                Rekening Tujuan
              </label>

              <input
                type="text"
                required
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                maxLength={255}
                className="mb-6 w-full rounded-xl border border-[#E8E3ED] px-4 py-3 text-sm outline-none transition focus:border-[#C5A56B] focus:ring-1 focus:ring-[#C5A56B]"
              />

              <div className="mb-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <AlertCircle
                  className="shrink-0 text-amber-500"
                  size={18}
                />

                <p className="text-xs leading-relaxed text-amber-700">
                  Pengajuan akan menahan saldo sampai diproses oleh
                  Admin. Jika masih berstatus Menunggu, kamu dapat
                  membatalkannya untuk mengembalikan saldo tersedia.
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C5A56B] px-4 py-3.5 text-sm font-bold text-[#1A1025] shadow-lg transition hover:bg-[#D8BC80] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    Memproses...
                  </>
                ) : (
                  "Konfirmasi Penarikan"
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

