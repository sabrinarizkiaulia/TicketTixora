"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi } from "@/lib/api";
import {
  CheckCircle2, XCircle, LoaderCircle, ArrowLeft, Clock, X, Check,
} from "lucide-react";

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorLoad, setErrorLoad] = useState("");
  const [filterStatus, setFilterStatus] = useState("PENDING");

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalAction, setModalAction] = useState("APPROVE");
  const [proofOfTransfer, setProofOfTransfer] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setErrorLoad("");
      const res = await adminApi.getWithdrawals({ status: filterStatus });
      setWithdrawals(res.data || []);
    } catch (err) {
      setErrorLoad(err.message || "Gagal memuat data penarikan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filterStatus]);

  const handleOpenModal = (request, action) => {
    setSelectedRequest(request);
    setModalAction(action);
    setProofOfTransfer("");
    setRejectionReason("");
    setFormError("");
    setIsModalOpen(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setFormError("");
    if (modalAction === "APPROVE" && !proofOfTransfer) return setFormError("Silakan unggah bukti transfer.");
    if (modalAction === "REJECT" && !rejectionReason) return setFormError("Silakan masukkan alasan penolakan.");

    setIsSubmitting(true);
    try {
      await adminApi.reviewWithdrawal(selectedRequest.id, {
        action: modalAction,
        proof_of_transfer: proofOfTransfer,
        rejection_reason: rejectionReason,
      });
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(err.message || "Gagal memproses persetujuan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-600">
          <ArrowLeft size={16} /> Kembali ke Dashboard
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Persetujuan Penarikan Dana</h1>
        <p className="text-sm text-slate-500 mb-8">Kelola pengajuan penarikan dana dari Event Organizer (EO).</p>

        <div className="mb-6 flex bg-slate-100 rounded-xl p-1 w-fit">
          {["PENDING", "SUCCESS", "REJECTED"].map((status) => (
            <button key={status} onClick={() => setFilterStatus(status)} className={`px-4 py-2 text-sm font-semibold rounded-lg transition ${filterStatus === status ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
              {status}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF9FB] border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold">Tanggal Pengajuan</th>
                <th className="px-6 py-4 font-semibold">Nama EO</th>
                <th className="px-6 py-4 font-semibold">Nominal</th>
                <th className="px-6 py-4 font-semibold">Rekening Tujuan</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center"><LoaderCircle className="animate-spin inline text-blue-500" /></td></tr>
              ) : errorLoad ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-rose-500">{errorLoad}</td></tr>
              ) : withdrawals.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-500">Tidak ada data penarikan.</td></tr>
              ) : (
                withdrawals.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 text-slate-600">{formatDate(req.created_at)}</td>
                    <td className="px-6 py-4 font-semibold text-slate-800">{req.eo_name}</td>
                    <td className="px-6 py-4 font-bold text-[#1A0F21]">{formatRupiah(req.amount)}</td>
                    <td className="px-6 py-4 text-slate-600">{req.bank_account}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold ${req.status === "PENDING" ? "bg-amber-100 text-amber-700" : req.status === "SUCCESS" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                        {req.status === "PENDING" && <Clock size={14} />}
                        {req.status === "SUCCESS" && <CheckCircle2 size={14} />}
                        {req.status === "REJECTED" && <XCircle size={14} />}
                        {req.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {req.status === "PENDING" ? (
                        <div className="flex justify-end gap-2">
                          <button onClick={() => handleOpenModal(req, "APPROVE")} className="flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-600 transition hover:bg-emerald-100"><Check size={14} /> Setujui</button>
                          <button onClick={() => handleOpenModal(req, "REJECT")} className="flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-100"><X size={14} /> Tolak</button>
                        </div>
                      ) : (<span className="text-xs text-slate-400">{req.status === "SUCCESS" ? "Transfer selesai" : "Telah ditolak"}</span>)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h3 className="font-bold text-slate-800">{modalAction === "APPROVE" ? "Setujui Penarikan" : "Tolak Penarikan"}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmitReview} className="p-5">
              <div className="mb-4 rounded-xl bg-[#FAF9FB] p-4 border border-slate-200">
                <p className="text-xs text-slate-500">Pengajuan dari <strong className="text-slate-800">{selectedRequest.eo_name}</strong></p>
                <p className="text-lg font-black text-blue-600 mt-1">{formatRupiah(selectedRequest.amount)}</p>
                <p className="text-xs text-slate-500 mt-1">Tujuan: {selectedRequest.bank_account}</p>
              </div>
              {modalAction === "APPROVE" ? (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Link Bukti Transfer</label>
                  <input type="url" placeholder="https://link-gambar-bukti-transfer.com" value={proofOfTransfer} onChange={(e) => setProofOfTransfer(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none" />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Alasan Penolakan</label>
                  <textarea placeholder="Contoh: Rekening tidak valid." value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none min-h-[100px]" />
                </div>
              )}
              {formError && <p className="mt-2 text-xs text-rose-500">{formError}</p>}
              <button type="submit" disabled={isSubmitting} className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md transition ${modalAction === "APPROVE" ? "bg-emerald-500 hover:bg-emerald-600" : "bg-rose-500 hover:bg-rose-600"} disabled:opacity-50`}>
                {isSubmitting ? <LoaderCircle size={18} className="animate-spin" /> : null}
                {isSubmitting ? "Memproses..." : modalAction === "APPROVE" ? "Konfirmasi Persetujuan" : "Konfirmasi Penolakan"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
