
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  getToken as getStoredToken,
  getStoredUser,
} from "@/lib/api";
import {
  Wallet,
  ArrowDownToLine,
  TrendingUp,
  Clock3,
  CheckCircle2,
  XCircle,
  Ban,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Building2,
  CreditCard,
  History,
  ArrowLeft,
  Info,
  ReceiptText,
  X,
  Trash2,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const MIN_WITHDRAWAL = 10000;

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const STATUS_CONFIG = {
  PENDING: {
    label: "Menunggu Persetujuan",
    className: "border-amber-200 bg-amber-50 text-amber-700",
    icon: Clock3,
  },
  SUCCESS: {
    label: "Berhasil Dicairkan",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Ditolak",
    className: "border-rose-200 bg-rose-50 text-rose-700",
    icon: XCircle,
  },
  CANCELLED: {
    label: "Dibatalkan",
    className: "border-slate-200 bg-slate-100 text-slate-600",
    icon: Ban,
  },
};

function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.PENDING;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${config.className}`}
    >
      <Icon size={13} />
      {config.label}
    </span>
  );
}

function BalanceCard({ title, value, description, icon: Icon, variant }) {
  const variants = {
    purple: "bg-[#4C2A8C] text-white",
    white: "border border-[#E6E1EE] bg-white text-[#241B33]",
    amber: "border border-amber-200 bg-amber-50 text-amber-900",
    green: "border border-emerald-200 bg-emerald-50 text-emerald-900",
  };

  const iconVariants = {
    purple: "bg-white/15 text-white",
    white: "bg-violet-50 text-violet-700",
    amber: "bg-amber-100 text-amber-700",
    green: "bg-emerald-100 text-emerald-700",
  };

  return (
    <div className={`rounded-2xl p-5 shadow-sm ${variants[variant]}`}>
      <div className="flex items-center justify-between gap-3">
        <p
          className={`text-sm font-medium ${
            variant === "purple" ? "text-white/75" : "opacity-70"
          }`}
        >
          {title}
        </p>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconVariants[variant]}`}
        >
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-5 break-words text-2xl font-bold sm:text-3xl">
        {value}
      </p>

      <p
        className={`mt-2 text-xs ${
          variant === "purple" ? "text-white/70" : "opacity-60"
        }`}
      >
        {description}
      </p>
    </div>
  );
}

export default function EOKeuanganPage() {
  const [balance, setBalance] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);

  const [amount, setAmount] = useState("");
  const [bankAccount, setBankAccount] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [hidingId, setHidingId] = useState(null);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedWithdrawal, setSelectedWithdrawal] = useState(null);

  // Mengambil token dan user dari localStorage.
  const getToken = useCallback(() => {
    const token = getStoredToken();
    const user = getStoredUser();

    if (!token || !user) {
      throw new Error(
        "Sesi login tidak ditemukan. Silakan login kembali."
      );
    }

    const role = String(user.role || "").toUpperCase();

    if (role !== "EO") {
      throw new Error(
        "Halaman ini hanya dapat diakses oleh akun Event Organizer."
      );
    }

    return token;
  }, []);

  // Mengambil data saldo dan riwayat penarikan EO.
  const fetchRevenue = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const token = getToken();

        const response = await fetch(`${API_URL}/eo/revenue`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          cache: "no-store",
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Gagal mengambil data keuangan EO."
          );
        }

        const data = result.data || {};

        setBalance(data.balance || {});
        setWithdrawals(
          Array.isArray(data.history) ? data.history : []
        );
      } catch (err) {
        console.error("Fetch EO revenue error:", err);
        setError(
          err.message || "Terjadi kesalahan saat mengambil data."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [getToken]
  );

  useEffect(() => {
    fetchRevenue();
  }, [fetchRevenue]);

  const availableBalance = Number(
    balance?.available_to_withdraw || 0
  );

  const totalNet = Number(balance?.total_net || 0);
  const totalWithdrawn = Number(balance?.total_withdrawn || 0);
  const pendingWithdrawal = Number(
    balance?.pending_withdrawal || 0
  );
  const totalGross = Number(balance?.total_gross || 0);
  const platformFee = Number(balance?.platform_fee || 0);

  const pendingCount = useMemo(
    () =>
      withdrawals.filter((item) => item.status === "PENDING").length,
    [withdrawals]
  );

  // Mengirim pengajuan penarikan dana.
  const submitWithdrawal = async (event) => {
    event.preventDefault();

    if (submitting) return;

    const requestedAmount = Number(amount);

    if (
      !Number.isFinite(requestedAmount) ||
      requestedAmount < MIN_WITHDRAWAL
    ) {
      setError("Minimal penarikan dana adalah Rp10.000.");
      return;
    }

    if (requestedAmount > availableBalance) {
      setError("Nominal penarikan melebihi saldo yang tersedia.");
      return;
    }

    if (!bankAccount.trim()) {
      setError("Informasi rekening bank wajib diisi.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccessMessage("");

      const token = getToken();

      const response = await fetch(`${API_URL}/eo/withdrawals`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          amount: requestedAmount,
          bank_account: bankAccount.trim(),
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal mengirim pengajuan penarikan."
        );
      }

      setSuccessMessage(
        result.message || "Pengajuan penarikan berhasil dikirim."
      );

      setAmount("");
      setBankAccount("");

      await fetchRevenue(true);
    } catch (err) {
      console.error("Submit withdrawal error:", err);
      setError(
        err.message || "Gagal mengirim pengajuan penarikan."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Membatalkan pengajuan yang masih berstatus PENDING.
  const cancelWithdrawal = async (withdrawal) => {
    if (cancellingId) return;

    const confirmed = window.confirm(
      `Batalkan pengajuan WD-${withdrawal.id} sebesar ${formatRupiah(
        withdrawal.amount
      )}? Saldo akan kembali tersedia.`
    );

    if (!confirmed) return;

    try {
      setCancellingId(withdrawal.id);
      setError("");
      setSuccessMessage("");

      const token = getToken();

      const response = await fetch(
        `${API_URL}/eo/withdrawals/${withdrawal.id}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal membatalkan pengajuan penarikan."
        );
      }

      setSuccessMessage(
        result.message || "Pengajuan penarikan berhasil dibatalkan."
      );

      setSelectedWithdrawal(null);
      await fetchRevenue(true);
    } catch (err) {
      console.error("Cancel withdrawal error:", err);
      setError(
        err.message || "Gagal membatalkan penarikan."
      );
    } finally {
      setCancellingId(null);
    }
  };

  // Menyembunyikan riwayat penarikan SUCCESS dari halaman EO.
  // Data transaksi tetap tersimpan di database.
  const hideWithdrawal = async (withdrawal) => {
    if (hidingId || withdrawal.status !== "SUCCESS") return;

    const confirmed = window.confirm(
      `Sembunyikan riwayat WD-${withdrawal.id} sebesar ${formatRupiah(
        withdrawal.amount
      )} dari halaman keuangan EO? Data transaksi tetap tersimpan.`
    );

    if (!confirmed) return;

    try {
      setHidingId(withdrawal.id);
      setError("");
      setSuccessMessage("");

      const token = getToken();

      const response = await fetch(
        `${API_URL}/eo/withdrawals/${withdrawal.id}/hide`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal menyembunyikan riwayat penarikan."
        );
      }

      setWithdrawals((previous) =>
        previous.filter(
          (item) => Number(item.id) !== Number(withdrawal.id)
        )
      );

      setSelectedWithdrawal((current) =>
        Number(current?.id) === Number(withdrawal.id)
          ? null
          : current
      );

      setSuccessMessage(
        result.message || "Riwayat penarikan berhasil disembunyikan."
      );
    } catch (err) {
      console.error("Hide withdrawal error:", err);
      setError(
        err.message || "Gagal menyembunyikan riwayat penarikan."
      );
    } finally {
      setHidingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8F7FC] px-4 py-6 text-[#241B33] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* HEADER */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/eo/dashboard"
              className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#6D3FC9] hover:text-[#4C2A8C]"
            >
              <ArrowLeft size={16} />
              Kembali ke Dashboard EO
            </Link>

            <div className="flex items-center gap-2 text-sm font-medium text-[#8A8199]">
              <Wallet size={16} />
              Keuangan Organizer
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Pendapatan & Penarikan Dana
            </h1>

            <p className="mt-2 text-sm text-[#8A8199]">
              Pantau pendapatan konser dan kelola pencairan dana organisasi.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchRevenue(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E6E1EE] bg-white px-4 py-3 text-sm font-semibold text-[#4C2A8C] shadow-sm hover:bg-[#F7F5FA] disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            Perbarui Data
          </button>
        </header>

        {/* ALERT ERROR */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              className="ml-auto"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* ALERT SUCCESS */}
        {successMessage && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <p>{successMessage}</p>
            <button
              type="button"
              onClick={() => setSuccessMessage("")}
              className="ml-auto"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#8A8199]">
            <LoaderCircle size={23} className="animate-spin" />
            Memuat data keuangan...
          </div>
        ) : (
          <>
            {/* RINGKASAN SALDO */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-bold">Ringkasan Keuangan</h2>
                <span className="text-xs text-[#8A8199]">
                  Berdasarkan transaksi yang sudah dibayar
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <BalanceCard
                  title="Saldo Tersedia"
                  value={formatRupiah(availableBalance)}
                  description="Dana yang dapat diajukan untuk penarikan"
                  icon={Wallet}
                  variant="purple"
                />

                <BalanceCard
                  title="Total Pendapatan EO"
                  value={formatRupiah(totalNet)}
                  description="Pendapatan bersih setelah komisi platform"
                  icon={TrendingUp}
                  variant="white"
                />

                <BalanceCard
                  title="Penarikan Berhasil"
                  value={formatRupiah(totalWithdrawn)}
                  description="Dana yang sudah dicairkan"
                  icon={CheckCircle2}
                  variant="green"
                />

                <BalanceCard
                  title="Dana Dalam Proses"
                  value={formatRupiah(pendingWithdrawal)}
                  description="Saldo yang sedang dicadangkan"
                  icon={Clock3}
                  variant="amber"
                />
              </div>
            </section>

            {/* RINGKASAN PENDAPATAN */}
            <section className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-[#E6E1EE] bg-white p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                    <ReceiptText size={19} />
                  </div>

                  <div>
                    <p className="text-sm font-semibold">
                      Total Penjualan Kotor
                    </p>
                    <p className="text-xs text-[#8A8199]">
                      Nilai transaksi yang tercatat
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-2xl font-bold">
                  {formatRupiah(totalGross)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E1EE] bg-white p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <Building2 size={19} />
                  </div>

                  <div>
                    <p className="text-sm font-semibold">
                      Komisi Platform
                    </p>
                    <p className="text-xs text-[#8A8199]">
                      Total biaya layanan platform
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-2xl font-bold">
                  {formatRupiah(platformFee)}
                </p>
              </div>
            </section>

            {/* FORM PENARIKAN */}
            <section className="grid items-start gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <div className="rounded-2xl border border-[#E6E1EE] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                    <ArrowDownToLine size={21} />
                  </div>

                  <div>
                    <h2 className="font-bold">Ajukan Penarikan Dana</h2>
                    <p className="mt-1 text-xs text-[#8A8199]">
                      Isi nominal dan informasi rekening tujuan.
                    </p>
                  </div>
                </div>

                <form onSubmit={submitWithdrawal} className="mt-6 space-y-5">
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <label className="text-sm font-semibold">
                        Nominal Penarikan
                      </label>

                      <span className="text-xs text-[#8A8199]">
                        Minimal Rp10.000
                      </span>
                    </div>

                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-[#8A8199]">
                        Rp
                      </span>

                      <input
                        type="number"
                        min={MIN_WITHDRAWAL}
                        step="1000"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        placeholder="Contoh: 500000"
                        required
                        className="w-full rounded-xl border border-[#E6E1EE] bg-[#FCFBFE] py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-violet-500"
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap gap-2">
                      {[100000, 250000, 500000].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setAmount(String(value))}
                          disabled={availableBalance < value}
                          className="rounded-lg border border-[#E6E1EE] px-3 py-2 text-xs font-semibold text-[#6D3FC9] hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {formatRupiah(value)}
                        </button>
                      ))}
                    </div>

                    <p className="mt-2 text-xs text-[#8A8199]">
                      Saldo tersedia:{" "}
                      <strong className="text-[#4C2A8C]">
                        {formatRupiah(availableBalance)}
                      </strong>
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Informasi Rekening Bank
                    </label>

                    <div className="relative">
                      <CreditCard
                        size={17}
                        className="absolute left-4 top-4 text-[#8A8199]"
                      />

                      <textarea
                        value={bankAccount}
                        onChange={(event) =>
                          setBankAccount(event.target.value)
                        }
                        rows={3}
                        maxLength={255}
                        required
                        placeholder="Contoh: BCA - 1234567890 - Nama Pemilik Rekening"
                        className="w-full rounded-xl border border-[#E6E1EE] bg-[#FCFBFE] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-violet-500"
                      />
                    </div>

                    <p className="mt-2 text-xs text-[#8A8199]">
                      Maksimal 255 karakter. Pastikan nomor rekening dan nama
                      pemilik sudah benar.
                    </p>
                  </div>

                  <div className="rounded-xl border border-violet-100 bg-violet-50 p-4">
                    <div className="flex items-start gap-2.5">
                      <Info
                        size={18}
                        className="mt-0.5 shrink-0 text-violet-700"
                      />

                      <div className="text-xs leading-5 text-violet-900">
                        <p className="font-bold">Informasi pengajuan</p>
                        <p className="mt-1">
                          Setelah dikirim, dana akan dicadangkan dan status
                          pengajuan menjadi Menunggu Persetujuan Admin.
                          Pengajuan yang masih menunggu dapat dibatalkan.
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      availableBalance < MIN_WITHDRAWAL
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6D3FC9] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#4C2A8C] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <LoaderCircle
                          size={18}
                          className="animate-spin"
                        />
                        Mengirim Pengajuan...
                      </>
                    ) : (
                      <>
                        <ArrowDownToLine size={18} />
                        Ajukan Penarikan
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* INFORMASI */}
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#E6E1EE] bg-white p-5">
                  <h3 className="font-bold">Alur Penarikan Dana</h3>

                  <div className="mt-5 space-y-5">
                    <div className="flex gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
                        1
                      </div>
                      <div>
                        <p className="text-sm font-semibold">
                          Kirim Pengajuan
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#8A8199]">
                          EO mengisi nominal dan rekening tujuan.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
                        2
                      </div>
                      <div>
                        <p className="text-sm font-semibold">
                          Pemeriksaan Admin
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#8A8199]">
                          Admin memeriksa pengajuan dan memproses pencairan.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
                        3
                      </div>
                      <div>
                        <p className="text-sm font-semibold">
                          Dana Dicairkan
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#8A8199]">
                          Status berubah menjadi Berhasil setelah Admin
                          mencatat bukti transfer.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                  <div className="flex items-center gap-2 text-amber-800">
                    <Info size={18} />
                    <h3 className="text-sm font-bold">
                      Perlu Diperhatikan
                    </h3>
                  </div>

                  <p className="mt-3 text-xs leading-6 text-amber-900">
                    Saldo yang sedang menunggu persetujuan tidak dapat
                    digunakan untuk pengajuan baru. Jika pengajuan ditolak
                    atau dibatalkan, saldo yang dicadangkan akan tersedia
                    kembali.
                  </p>
                </div>
              </div>
            </section>

            {/* RIWAYAT PENARIKAN */}
            <section className="overflow-hidden rounded-2xl border border-[#E6E1EE] bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-3 border-b border-[#E6E1EE] p-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                    <History size={19} />
                  </div>

                  <div>
                    <h2 className="font-bold">Riwayat Penarikan</h2>
                    <p className="mt-1 text-xs text-[#8A8199]">
                      {withdrawals.length} pengajuan tercatat
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                  {pendingCount} pengajuan menunggu
                </div>
              </div>

              {withdrawals.length === 0 ? (
                <div className="flex min-h-52 flex-col items-center justify-center px-5 text-center">
                  <Wallet size={30} className="text-[#B7AEC5]" />
                  <p className="mt-3 font-semibold">
                    Belum Ada Riwayat Penarikan
                  </p>
                  <p className="mt-1 text-sm text-[#8A8199]">
                    Pengajuan penarikan yang kamu buat akan muncul di sini.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-[#F8F7FC] text-xs uppercase tracking-wide text-[#8A8199]">
                      <tr>
                        <th className="px-5 py-4">Referensi</th>
                        <th className="px-5 py-4">Tanggal</th>
                        <th className="px-5 py-4">Nominal</th>
                        <th className="px-5 py-4">Rekening</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4 text-right">Aksi</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#F0EDF5]">
                      {withdrawals.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-[#FCFBFE]"
                        >
                          <td className="px-5 py-4 font-semibold text-violet-700">
                            WD-{item.id}
                          </td>

                          <td className="px-5 py-4 text-xs text-[#71677F]">
                            {formatDate(item.created_at)}
                          </td>

                          <td className="px-5 py-4 font-bold">
                            {formatRupiah(item.amount)}
                          </td>

                          <td className="max-w-[220px] break-words px-5 py-4 text-xs text-[#71677F]">
                            {item.bank_account || "-"}
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge status={item.status} />
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedWithdrawal(item)}
                              className="rounded-lg border border-[#E6E1EE] px-3 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-50"
                            >
                              Detail
                            </button>

                            {item.status === "PENDING" && (
                              <button
                                type="button"
                                onClick={() => cancelWithdrawal(item)}
                                disabled={cancellingId === item.id}
                                className="ml-2 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                              >
                                {cancellingId === item.id
                                  ? "Membatalkan..."
                                  : "Batalkan"}
                              </button>
                            )}

                            {item.status === "SUCCESS" && (
                              <button
                                type="button"
                                onClick={() => hideWithdrawal(item)}
                                disabled={hidingId === item.id}
                                className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {hidingId === item.id ? (
                                  <>
                                    <LoaderCircle
                                      size={13}
                                      className="animate-spin"
                                    />
                                    Menghapus...
                                  </>
                                ) : (
                                  <>
                                    <Trash2 size={13} />
                                    Hapus
                                  </>
                                )}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* MODAL DETAIL PENARIKAN */}
      {selectedWithdrawal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1B102B]/60 p-4">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6E1EE] px-6 py-5">
              <div>
                <h2 className="font-bold">Detail Penarikan</h2>
                <p className="mt-1 text-xs text-[#8A8199]">
                  Referensi WD-{selectedWithdrawal.id}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedWithdrawal(null)}
                className="rounded-lg p-2 text-[#8A8199] hover:bg-[#F7F5FA]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="rounded-xl bg-[#F8F7FC] p-4">
                <p className="text-xs text-[#8A8199]">
                  Nominal penarikan
                </p>

                <p className="mt-2 text-2xl font-bold text-[#4C2A8C]">
                  {formatRupiah(selectedWithdrawal.amount)}
                </p>

                <div className="mt-3">
                  <StatusBadge status={selectedWithdrawal.status} />
                </div>
              </div>

              <div>
                <p className="text-xs text-[#8A8199]">
                  Rekening tujuan
                </p>
                <p className="mt-1 break-words text-sm font-semibold">
                  {selectedWithdrawal.bank_account || "-"}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#8A8199]">
                  Tanggal pengajuan
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {formatDate(selectedWithdrawal.created_at)}
                </p>
              </div>

              {selectedWithdrawal.rejection_reason && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                  <p className="text-xs font-bold text-rose-700">
                    Alasan penolakan
                  </p>
                  <p className="mt-2 text-sm leading-6 text-rose-800">
                    {selectedWithdrawal.rejection_reason}
                  </p>
                </div>
              )}

              {selectedWithdrawal.proof_of_transfer && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <p className="text-xs font-bold text-emerald-700">
                    Bukti transfer
                  </p>
                  <p className="mt-2 break-all text-sm text-emerald-800">
                    {selectedWithdrawal.proof_of_transfer}
                  </p>

                  {/^https?:\/\//i.test(
                    selectedWithdrawal.proof_of_transfer
                  ) && (
                    <a
                      href={selectedWithdrawal.proof_of_transfer}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex text-sm font-semibold text-emerald-700 underline"
                    >
                      Lihat bukti transfer
                    </a>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setSelectedWithdrawal(null)}
                className="w-full rounded-xl border border-[#E6E1EE] px-5 py-3 text-sm font-semibold text-[#71677F] hover:bg-[#F8F7FC]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
