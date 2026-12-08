
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getToken as getStoredToken,
  getStoredUser,
} from "@/lib/api";
import {
  Wallet,
  Search,
  RefreshCw,
  Clock3,
  CheckCircle2,
  XCircle,
  Ban,
  Eye,
  X,
  LoaderCircle,
  AlertCircle,
  Building2,
  CreditCard,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const STATUS_OPTIONS = [
  { value: "SEMUA", label: "Semua Status" },
  { value: "PENDING", label: "Menunggu" },
  { value: "SUCCESS", label: "Berhasil" },
  { value: "REJECTED", label: "Ditolak" },
  { value: "CANCELLED", label: "Dibatalkan" },
];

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
    label: "Menunggu",
    className: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Clock3,
  },
  SUCCESS: {
    label: "Berhasil",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Ditolak",
    className: "bg-rose-50 text-rose-700 border-rose-200",
    icon: XCircle,
  },
  CANCELLED: {
    label: "Dibatalkan",
    className: "bg-slate-100 text-slate-600 border-slate-200",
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

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-[#E6E1EE] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-[#8A8199]">{title}</p>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}
        >
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold text-[#241B33]">
        {value}
      </p>
    </div>
  );
}

export default function AdminPenarikanPage() {
  const [withdrawals, setWithdrawals] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedWithdrawal, setSelectedWithdrawal] = useState(null);
  const [modalAction, setModalAction] = useState("");

  const [proofOfTransfer, setProofOfTransfer] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");

  // Mengambil token dari localStorage sesuai sistem login TicketTixora.
  const getToken = useCallback(() => {
    const token = getStoredToken();
    const user = getStoredUser();

    if (!token || !user) {
      throw new Error(
        "Sesi login tidak ditemukan. Silakan login kembali."
      );
    }

    const role = String(user.role || "").toUpperCase();

    if (role !== "ADMIN") {
      throw new Error(
        "Halaman ini hanya dapat diakses oleh Admin."
      );
    }

    return token;
  }, []);

  // Mengambil seluruh data pengajuan penarikan.
  const fetchWithdrawals = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");
        setSuccessMessage("");

        const token = getToken();

        const params = new URLSearchParams();

        if (statusFilter !== "SEMUA") {
          params.set("status", statusFilter);
        }

        if (search.trim()) {
          params.set("search", search.trim());
        }

        const response = await fetch(
          `${API_URL}/admin/withdrawals?${params.toString()}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
            cache: "no-store",
          }
        );

        const result = await response.json().catch(() => ({}));

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Gagal mengambil data penarikan EO."
          );
        }

        setWithdrawals(
          Array.isArray(result.data) ? result.data : []
        );
      } catch (err) {
        console.error("Fetch withdrawals error:", err);

        setError(
          err.message || "Terjadi kesalahan saat mengambil data."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [getToken, search, statusFilter]
  );

  useEffect(() => {
    fetchWithdrawals();
  }, [fetchWithdrawals]);

  // Menghitung statistik dari data yang sedang ditampilkan.
  const statistics = useMemo(() => {
    const totalPending = withdrawals.filter(
      (item) => item.status === "PENDING"
    );

    const totalSuccess = withdrawals.filter(
      (item) => item.status === "SUCCESS"
    );

    const totalRejected = withdrawals.filter(
      (item) => item.status === "REJECTED"
    );

    return {
      pending: totalPending.length,
      success: totalSuccess.length,
      rejected: totalRejected.length,
      pendingAmount: totalPending.reduce(
        (total, item) => total + Number(item.amount || 0),
        0
      ),
    };
  }, [withdrawals]);

  // Membuka modal detail atau pemeriksaan.
  const openReviewModal = (withdrawal, action) => {
    setSelectedWithdrawal(withdrawal);
    setModalAction(action);
    setProofOfTransfer(withdrawal.proof_of_transfer || "");
    setRejectionReason("");
    setError("");
    setSuccessMessage("");
  };

  // Menutup modal.
  const closeModal = () => {
    if (processing) return;

    setSelectedWithdrawal(null);
    setModalAction("");
    setProofOfTransfer("");
    setRejectionReason("");
  };

  // Mengirim keputusan Admin ke backend.
  const submitReview = async (event) => {
    event.preventDefault();

    if (!selectedWithdrawal || processing) return;

    if (modalAction === "APPROVE" && !proofOfTransfer.trim()) {
      setError("Bukti transfer wajib diisi.");
      return;
    }

    if (modalAction === "REJECT" && !rejectionReason.trim()) {
      setError("Alasan penolakan wajib diisi.");
      return;
    }

    try {
      setProcessing(true);
      setError("");
      setSuccessMessage("");

      const token = getToken();

      const payload =
        modalAction === "APPROVE"
          ? {
              action: "APPROVE",
              proof_of_transfer: proofOfTransfer.trim(),
            }
          : {
              action: "REJECT",
              rejection_reason: rejectionReason.trim(),
            };

      const response = await fetch(
        `${API_URL}/admin/withdrawals/${selectedWithdrawal.id}/review`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal memproses pengajuan penarikan."
        );
      }

      setSuccessMessage(
        result.message || "Pengajuan berhasil diproses."
      );

      setSelectedWithdrawal(null);
      setModalAction("");
      setProofOfTransfer("");
      setRejectionReason("");

      await fetchWithdrawals(true);
    } catch (err) {
      console.error("Review withdrawal error:", err);

      setError(
        err.message || "Gagal memproses penarikan."
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC] px-4 py-6 text-[#241B33] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-[#8A8199]">
              <Wallet size={16} />
              Manajemen Keuangan
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Penarikan Dana EO
            </h1>

            <p className="mt-2 text-sm text-[#8A8199]">
              Periksa dan kelola pengajuan pencairan dana dari Event Organizer.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchWithdrawals(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E6E1EE] bg-white px-4 py-3 text-sm font-semibold text-[#4C2A8C] shadow-sm transition hover:bg-[#F7F5FA] disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            Perbarui Data
          </button>
        </div>

        {/* ALERT */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {successMessage && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <p>{successMessage}</p>
          </div>
        )}

        {/* STATISTIK */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Menunggu Pemeriksaan"
            value={statistics.pending}
            icon={Clock3}
            color="bg-amber-50 text-amber-600"
          />

          <StatCard
            title="Total Berhasil"
            value={statistics.success}
            icon={CheckCircle2}
            color="bg-emerald-50 text-emerald-600"
          />

          <StatCard
            title="Total Ditolak"
            value={statistics.rejected}
            icon={XCircle}
            color="bg-rose-50 text-rose-600"
          />

          <StatCard
            title="Dana Menunggu"
            value={formatRupiah(statistics.pendingAmount)}
            icon={Wallet}
            color="bg-violet-50 text-violet-700"
          />
        </div>

        {/* TABEL */}
        <section className="overflow-hidden rounded-2xl border border-[#E6E1EE] bg-white shadow-sm">
          <div className="border-b border-[#E6E1EE] p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-bold text-[#241B33]">
                  Daftar Pengajuan Penarikan
                </h2>

                <p className="mt-1 text-xs text-[#8A8199]">
                  {withdrawals.length} data ditemukan
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8199]"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Cari EO, rekening, atau ID..."
                    className="w-full rounded-xl border border-[#E6E1EE] bg-[#F8F7FC] py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-violet-400 sm:w-72"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="rounded-xl border border-[#E6E1EE] bg-[#F8F7FC] px-4 py-2.5 text-sm outline-none focus:border-violet-400"
                >
                  {STATUS_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#8A8199]">
              <LoaderCircle size={22} className="animate-spin" />
              Memuat data penarikan...
            </div>
          ) : withdrawals.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <Wallet size={25} />
              </div>

              <h3 className="mt-4 font-bold">
                Belum Ada Pengajuan
              </h3>

              <p className="mt-2 max-w-sm text-sm text-[#8A8199]">
                Tidak ada data penarikan yang sesuai dengan pencarian atau filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-[#F8F7FC] text-xs uppercase tracking-wide text-[#8A8199]">
                  <tr>
                    <th className="px-5 py-4">EO / Pengajuan</th>
                    <th className="px-5 py-4">Informasi Rekening</th>
                    <th className="px-5 py-4">Nominal</th>
                    <th className="px-5 py-4">Tanggal</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Tindakan</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0EDF5]">
                  {withdrawals.map((item) => (
                    <tr
                      key={item.id}
                      className="transition hover:bg-[#FCFBFE]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                            <Building2 size={18} />
                          </div>

                          <div>
                            <p className="font-semibold text-[#241B33]">
                              {item.eo_name || `EO #${item.eo_id}`}
                            </p>

                            <p className="mt-1 text-xs text-[#8A8199]">
                              {item.eo_email || "-"}
                            </p>

                            <p className="mt-1 text-xs text-violet-700">
                              WD-{item.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-[#4C2A8C]">
                          <CreditCard size={15} />

                          <span className="max-w-[220px] break-words text-xs text-[#51475E]">
                            {item.bank_account || "-"}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 font-bold text-[#241B33]">
                        {formatRupiah(item.amount)}
                      </td>

                      <td className="px-5 py-4 text-xs text-[#71677F]">
                        <div className="flex items-center gap-2">
                          <CalendarDays size={14} />
                          {formatDate(item.created_at)}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={item.status} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              openReviewModal(item, "DETAIL")
                            }
                            title="Lihat detail"
                            className="rounded-lg border border-[#E6E1EE] p-2 text-[#6D3FC9] transition hover:bg-violet-50"
                          >
                            <Eye size={16} />
                          </button>

                          {item.status === "PENDING" && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  openReviewModal(item, "APPROVE")
                                }
                                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                              >
                                Setujui
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  openReviewModal(item, "REJECT")
                                }
                                className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
                              >
                                Tolak
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* INFORMASI */}
        <div className="flex items-start gap-3 rounded-2xl border border-violet-100 bg-violet-50 p-4 text-sm text-violet-900">
          <ShieldCheck size={20} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-semibold">
              Prosedur pencairan dana
            </p>

            <p className="mt-1 leading-6 text-violet-800">
              Pastikan transfer ke rekening EO telah dilakukan sebelum menekan
              Setujui. Sistem mencatat status berhasil dan bukti transfer,
              bukan mengirim uang secara otomatis.
            </p>
          </div>
        </div>
      </div>

      {/* MODAL DETAIL / REVIEW */}
      {selectedWithdrawal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#1B102B]/60 p-4">
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6E1EE] px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#241B33]">
                  {modalAction === "APPROVE"
                    ? "Setujui Penarikan"
                    : modalAction === "REJECT"
                      ? "Tolak Penarikan"
                      : "Detail Penarikan"}
                </h2>

                <p className="mt-1 text-xs text-[#8A8199]">
                  Referensi WD-{selectedWithdrawal.id}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={processing}
                className="rounded-lg p-2 text-[#8A8199] hover:bg-[#F7F5FA]"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={submitReview} className="space-y-5 p-6">
              <div className="rounded-xl bg-[#F8F7FC] p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-[#8A8199]">
                    Nominal penarikan
                  </span>

                  <StatusBadge status={selectedWithdrawal.status} />
                </div>

                <p className="mt-2 text-2xl font-bold text-[#4C2A8C]">
                  {formatRupiah(selectedWithdrawal.amount)}
                </p>

                <div className="mt-4 grid gap-3 border-t border-[#E6E1EE] pt-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-[#8A8199]">
                      Nama EO
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      {selectedWithdrawal.eo_name || "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#8A8199]">
                      Email
                    </p>

                    <p className="mt-1 break-all text-sm font-semibold">
                      {selectedWithdrawal.eo_email || "-"}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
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
                </div>
              </div>

              {selectedWithdrawal.status === "REJECTED" &&
                selectedWithdrawal.rejection_reason && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                    <p className="text-xs font-bold text-rose-700">
                      Alasan penolakan
                    </p>

                    <p className="mt-2 text-sm text-rose-800">
                      {selectedWithdrawal.rejection_reason}
                    </p>
                  </div>
                )}

              {selectedWithdrawal.status === "SUCCESS" &&
                selectedWithdrawal.proof_of_transfer && (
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
                        Buka bukti transfer
                      </a>
                    )}
                  </div>
                )}

              {modalAction === "APPROVE" && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#241B33]">
                    Bukti Transfer
                  </label>

                  <textarea
                    value={proofOfTransfer}
                    onChange={(event) =>
                      setProofOfTransfer(event.target.value)
                    }
                    rows={3}
                    required
                    placeholder="Masukkan URL atau lokasi bukti transfer..."
                    className="w-full rounded-xl border border-[#E6E1EE] px-4 py-3 text-sm outline-none focus:border-violet-500"
                  />

                  <p className="mt-2 text-xs text-[#8A8199]">
                    Backend saat ini menerima bukti transfer dalam bentuk teks
                    atau URL, bukan unggahan file langsung.
                  </p>
                </div>
              )}

              {modalAction === "REJECT" && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#241B33]">
                    Alasan Penolakan
                  </label>

                  <textarea
                    value={rejectionReason}
                    onChange={(event) =>
                      setRejectionReason(event.target.value)
                    }
                    rows={3}
                    required
                    placeholder="Tuliskan alasan pengajuan ditolak..."
                    className="w-full rounded-xl border border-[#E6E1EE] px-4 py-3 text-sm outline-none focus:border-rose-400"
                  />
                </div>
              )}

              {error && (
                <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={processing}
                  className="rounded-xl border border-[#E6E1EE] px-5 py-3 text-sm font-semibold text-[#71677F] hover:bg-[#F8F7FC]"
                >
                  Tutup
                </button>

                {modalAction === "APPROVE" && (
                  <button
                    type="submit"
                    disabled={processing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {processing && (
                      <LoaderCircle
                        size={16}
                        className="animate-spin"
                      />
                    )}

                    Konfirmasi Persetujuan
                  </button>
                )}

                {modalAction === "REJECT" && (
                  <button
                    type="submit"
                    disabled={processing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    {processing && (
                      <LoaderCircle
                        size={16}
                        className="animate-spin"
                      />
                    )}

                    Konfirmasi Penolakan
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
