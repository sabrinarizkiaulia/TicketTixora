"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Building2,
  CheckCircle2,
  XCircle,
  User,
  Mail,
  AlertCircle,
  RefreshCw,
  Eye,
  Phone,
  MapPin,
  CalendarDays,
  FileText,
  X,
  ClipboardCheck,
  Clock3,
  Filter,
  MessageSquare,
  Inbox,
  Loader2,
  Layers,
  ShieldCheck,
  ShieldX,
  Timer,
  ArrowRight,
  Sparkles,
} from "lucide-react";

import { apiRequest } from "@/lib/api";
import { formatTanggal, formatStatus } from "@/lib/formatter";

const STATUS_OPTIONS = [
  { value: "ALL", label: "Semua Status" },
  { value: "PENDING", label: "Menunggu" },
  { value: "UNDER_REVIEW", label: "Sedang Ditinjau" },
  { value: "NEED_REVISION", label: "Perlu Revisi" },
  { value: "APPROVED", label: "Disetujui" },
  { value: "REJECTED", label: "Ditolak" },
];

const REVIEWABLE_STATUS = ["PENDING", "UNDER_REVIEW", "NEED_REVISION"];

const getApplicantName = (app) =>
  app.applicant_name ||
  app.responsible_name ||
  app.user_name ||
  app.user?.name ||
  app.name ||
  "-";

const getApplicantEmail = (app) =>
  app.applicant_email ||
  app.user_email ||
  app.user?.email ||
  app.email ||
  "-";

const getStatusConfig = (status) => {
  switch (status) {
    case "APPROVED":
      return {
        bg: "bg-emerald-500",
        soft: "bg-emerald-50",
        text: "text-emerald-700",
        border: "border-emerald-200",
        icon: CheckCircle2,
        label: "Disetujui",
      };
    case "REJECTED":
      return {
        bg: "bg-rose-500",
        soft: "bg-rose-50",
        text: "text-rose-700",
        border: "border-rose-200",
        icon: XCircle,
        label: "Ditolak",
      };
    case "UNDER_REVIEW":
      return {
        bg: "bg-blue-500",
        soft: "bg-blue-50",
        text: "text-blue-700",
        border: "border-blue-200",
        icon: Clock3,
        label: "Sedang Ditinjau",
      };
    case "NEED_REVISION":
      return {
        bg: "bg-orange-500",
        soft: "bg-orange-50",
        text: "text-orange-700",
        border: "border-orange-200",
        icon: AlertCircle,
        label: "Perlu Revisi",
      };
    case "PENDING":
    default:
      return {
        bg: "bg-amber-500",
        soft: "bg-amber-50",
        text: "text-amber-700",
        border: "border-amber-200",
        icon: Timer,
        label: "Menunggu",
      };
  }
};

function StatusBadge({ status }) {
  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold ${config.soft} ${config.text} ${config.border}`}
    >
      <Icon size={12} />
      {formatStatus(status) || config.label}
    </span>
  );
}

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        <Icon size={17} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          {label}
        </p>
        <p className="mt-1 break-words text-sm font-semibold text-slate-900">
          {value || "-"}
        </p>
      </div>
    </div>
  );
}

/* =========================
   DETAIL MODAL (REDESIGN)
========================= */
function DetailModal({ application, onClose }) {
  if (!application) return null;

  const applicantName = getApplicantName(application);
  const applicantEmail = getApplicantEmail(application);
  const experiences =
    application.experiences || application.application_experiences || [];
  const documents =
    application.documents || application.application_documents || [];
  const config = getStatusConfig(application.status);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* HEADER GRADIENT */}
        <div className={`relative ${config.bg} px-6 py-5 text-white`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
                <Building2 size={24} />
              </div>
              <div>
                <h2 className="text-lg font-black">
                  {application.organization_name || "Detail Pengajuan"}
                </h2>
                <p className="mt-0.5 text-xs text-white/80">
                  {application.organization_type || "Event Organizer"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-white/20 p-2 transition hover:bg-white/30"
              aria-label="Tutup"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="max-h-[calc(92vh-100px)] space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* STATUS BAR */}
          <div className={`flex items-center justify-between rounded-2xl border p-4 ${config.soft} ${config.border}`}>
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${config.bg} text-white`}>
                <config.icon size={20} />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Status Pengajuan
                </p>
                <p className={`text-sm font-bold ${config.text}`}>
                  {formatStatus(application.status) || config.label}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              {formatTanggal(application.created_at || application.submitted_at)}
            </p>
          </div>

          {/* INFORMASI PEMOHON */}
          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
              <User size={16} className="text-blue-600" />
              Informasi Pemohon
            </h3>
            <div className="grid gap-4 rounded-2xl border border-slate-100 bg-slate-50/50 p-4 sm:grid-cols-2">
              <InfoItem icon={User} label="Nama Penanggung Jawab" value={applicantName} />
              <InfoItem icon={Mail} label="Email" value={applicantEmail} />
              <InfoItem icon={Phone} label="Nomor Telepon" value={application.phone || application.phone_number} />
              <InfoItem icon={CalendarDays} label="Tanggal Pengajuan" value={formatTanggal(application.created_at || application.submitted_at)} />
            </div>
          </section>

          {/* INFORMASI ORGANISASI */}
          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
              <MapPin size={16} className="text-blue-600" />
              Informasi Organisasi
            </h3>
            <div className="space-y-4 rounded-2xl border border-slate-100 bg-slate-50/50 p-4">
              <InfoItem icon={Building2} label="Nama Organisasi" value={application.organization_name} />
              <InfoItem icon={FileText} label="Alamat Organisasi" value={application.address || application.organization_address} />
              <InfoItem icon={ClipboardCheck} label="Jenis Organisasi" value={application.organization_type} />
            </div>
          </section>

          {/* PENGALAMAN */}
          {experiences.length > 0 && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
                <Clock3 size={16} className="text-blue-600" />
                Pengalaman Penyelenggaraan
              </h3>
              <div className="space-y-2">
                {experiences.map((experience, index) => (
                  <div key={experience.id || index} className="rounded-2xl border border-slate-100 bg-white p-4">
                    <p className="text-sm font-bold text-slate-900">
                      {experience.event_name || experience.name || `Pengalaman ${index + 1}`}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {experience.description || experience.role || "Tidak ada deskripsi"}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* DOKUMEN */}
          {documents.length > 0 && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900">
                <FileText size={16} className="text-blue-600" />
                Dokumen Pengajuan
              </h3>
              <div className="space-y-2">
                {documents.map((document, index) => (
                  <div key={document.id || index} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText size={18} className="shrink-0 text-slate-400" />
                      <span className="truncate text-sm font-medium text-slate-700">
                        {document.file_name || document.document_name || document.name || `Dokumen ${index + 1}`}
                      </span>
                    </div>
                    {(document.file_url || document.document_url || document.url) && (
                      <a
                        href={document.file_url || document.document_url || document.url}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600 transition hover:bg-blue-100"
                      >
                        Lihat
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* CATATAN ADMIN */}
          {application.admin_notes && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <p className="flex items-center gap-2 text-xs font-bold text-amber-800">
                <MessageSquare size={15} />
                Catatan Admin
              </p>
              <p className="mt-2 text-sm leading-relaxed text-amber-900">
                {application.admin_notes}
              </p>
            </section>
          )}

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================
   REVIEW MODAL (REDESIGN)
========================= */
function ReviewModal({ application, action, note, setNote, processing, onClose, onConfirm }) {
  if (!application || !action) return null;

  const isApprove = action === "APPROVED";

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* HEADER */}
        <div className={`px-6 py-5 ${isApprove ? "bg-emerald-500" : "bg-rose-500"} text-white`}>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
              {isApprove ? <CheckCircle2 size={24} /> : <XCircle size={24} />}
            </div>
            <div>
              <h2 className="text-lg font-black">
                {isApprove ? "Setujui Pengajuan?" : "Tolak Pengajuan?"}
              </h2>
              <p className="mt-0.5 text-xs text-white/80">
                {application.organization_name}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6">
          <p className="text-sm leading-relaxed text-slate-600">
            Kamu akan <strong className={isApprove ? "text-emerald-700" : "text-rose-700"}>
              {isApprove ? "menyetujui" : "menolak"}
            </strong> pengajuan dari <strong className="text-slate-900">{application.organization_name}</strong>.
          </p>

          <div className="mt-5">
            <label className="mb-2 block text-xs font-bold text-slate-700">
              Catatan Admin
              {!isApprove && <span className="ml-1 text-rose-500">*</span>}
            </label>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={4}
              placeholder={isApprove ? "Catatan persetujuan (opsional)..." : "Alasan penolakan wajib diisi..."}
              className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={processing}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={processing || (!isApprove && !note.trim())}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                isApprove ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
              }`}
            >
              {processing ? (
                <RefreshCw size={15} className="animate-spin" />
              ) : isApprove ? (
                <CheckCircle2 size={15} />
              ) : (
                <XCircle size={15} />
              )}
              {processing ? "Memproses..." : isApprove ? "Ya, Setujui" : "Ya, Tolak"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================
   MAIN PAGE (REDESIGN TOTAL)
========================= */
export default function AdminOrganizersPage() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedApplication, setSelectedApplication] = useState(null);
  const [reviewApplication, setReviewApplication] = useState(null);
  const [reviewAction, setReviewAction] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [processing, setProcessing] = useState(false);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiRequest("/admin/eo-applications");
      if (response.success === false) {
        throw new Error(response.message || "Gagal mengambil data pengajuan EO.");
      }
      const result = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.applications)
          ? response.data.applications
          : Array.isArray(response.applications)
            ? response.applications
            : [];
      setApps(result);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat memuat pengajuan EO.");
      setApps([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const filteredApps = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return apps.filter((app) => {
      const matchesSearch =
        !keyword ||
        (app.organization_name || "").toLowerCase().includes(keyword) ||
        getApplicantName(app).toLowerCase().includes(keyword) ||
        getApplicantEmail(app).toLowerCase().includes(keyword);
      const matchesStatus = statusFilter === "ALL" || app.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [apps, search, statusFilter]);

  const statusCounts = useMemo(() => {
    return {
      total: apps.length,
      pending: apps.filter((a) => a.status === "PENDING").length,
      reviewing: apps.filter((a) => a.status === "UNDER_REVIEW").length,
      revision: apps.filter((a) => a.status === "NEED_REVISION").length,
      approved: apps.filter((a) => a.status === "APPROVED").length,
      rejected: apps.filter((a) => a.status === "REJECTED").length,
    };
  }, [apps]);

  const openReview = (application, action) => {
    setReviewApplication(application);
    setReviewAction(action);
    setReviewNote("");
  };

  const closeReview = () => {
    if (processing) return;
    setReviewApplication(null);
    setReviewAction(null);
    setReviewNote("");
  };

  const handleReview = async () => {
    if (!reviewApplication || !reviewAction || processing) return;
    const isApprove = reviewAction === "APPROVED";
    if (!isApprove && !reviewNote.trim()) {
      setError("Catatan penolakan wajib diisi.");
      return;
    }
    setProcessing(true);
    setError("");
    setSuccessMessage("");
    try {
      const response = await apiRequest(
        `/admin/eo-applications/${reviewApplication.id}/review`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: reviewAction,
            admin_notes: reviewNote.trim() || (isApprove ? "Disetujui oleh Admin." : "Ditolak oleh Admin."),
          }),
        }
      );
      if (response.success === false) {
        throw new Error(response.message || "Gagal memproses pengajuan EO.");
      }
      setSuccessMessage(isApprove ? "Pengajuan EO berhasil disetujui." : "Pengajuan EO berhasil ditolak.");
      setReviewApplication(null);
      setReviewAction(null);
      setReviewNote("");
      await fetchApplications();
    } catch (err) {
      setError(err.message || "Gagal memproses pengajuan EO.");
    } finally {
      setProcessing(false);
    }
  };

  const canReview = (status) => REVIEWABLE_STATUS.includes(status);

  /* ===== CARD CONFIG ===== */
  const statCards = [
    {
      label: "Total Pengajuan",
      value: statusCounts.total,
      icon: Layers,
      bg: "bg-blue-500",
      soft: "bg-blue-50",
      text: "text-blue-700",
      border: "border-blue-200",
      filter: "ALL",
    },
    {
      label: "Menunggu",
      value: statusCounts.pending,
      icon: Timer,
      bg: "bg-amber-500",
      soft: "bg-amber-50",
      text: "text-amber-700",
      border: "border-amber-200",
      filter: "PENDING",
    },
    {
      label: "Disetujui",
      value: statusCounts.approved,
      icon: ShieldCheck,
      bg: "bg-emerald-500",
      soft: "bg-emerald-50",
      text: "text-emerald-700",
      border: "border-emerald-200",
      filter: "APPROVED",
    },
    {
      label: "Ditolak",
      value: statusCounts.rejected,
      icon: ShieldX,
      bg: "bg-rose-500",
      soft: "bg-rose-50",
      text: "text-rose-700",
      border: "border-rose-200",
      filter: "REJECTED",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      {/* HERO HEADER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 text-white shadow-xl sm:p-8">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/70">
            <Sparkles size={14} />
            <span>Administration</span>
            <ArrowRight size={12} />
            <span>Manajemen EO</span>
          </div>
          <h1 className="text-2xl font-black sm:text-3xl">
            Verifikasi Event Organizer
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/80">
            Kelola pengajuan pengguna yang ingin menjadi Event Organizer. Setujui atau tolak dengan catatan yang jelas.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={fetchApplications}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/25 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <div className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold text-white backdrop-blur">
              <Inbox size={16} />
              {statusCounts.total} Pengajuan
            </div>
          </div>
        </div>
      </div>

      {/* SUCCESS */}
      {successMessage && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <p className="flex-1 font-semibold">{successMessage}</p>
          <button type="button" onClick={() => setSuccessMessage("")} className="rounded-lg p-1 hover:bg-emerald-100">
            <X size={16} />
          </button>
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p className="flex-1 font-semibold">{error}</p>
          <button type="button" onClick={() => setError("")} className="rounded-lg p-1 hover:bg-rose-100">
            <X size={16} />
          </button>
        </div>
      )}

      {/* STAT CARDS — KLIK UNTUK FILTER */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const active = statusFilter === card.filter;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setStatusFilter(card.filter)}
              className={`group relative overflow-hidden rounded-2xl border bg-white p-5 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                active ? `${card.border} ring-2 ring-offset-2 ring-offset-slate-50` : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${card.soft} ${card.text} transition-transform group-hover:scale-110`}>
                  <Icon size={20} />
                </div>
                <span className={`rounded-full ${card.soft} ${card.text} px-2.5 py-1 text-[10px] font-bold`}>
                  {active ? "Aktif" : "Filter"}
                </span>
              </div>
              <p className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-500">
                {card.label}
              </p>
              <p className={`mt-1 text-2xl font-black ${card.text}`}>
                {loading ? "-" : card.value}
              </p>
              <div className={`absolute bottom-0 left-0 h-1 w-full ${card.bg} opacity-0 transition-opacity group-hover:opacity-100 ${active ? "opacity-100" : ""}`} />
            </button>
          );
        })}
      </section>

      {/* TABLE SECTION */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {/* FILTER BAR */}
        <div className="flex flex-col gap-4 border-b border-slate-100 bg-slate-50/50 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">Daftar Pengajuan EO</h2>
            <p className="mt-1 text-xs text-slate-500">{filteredApps.length} pengajuan ditemukan</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative sm:w-64">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari organisasi atau pemohon..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              />
            </div>
            <div className="relative sm:w-48">
              <Filter size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm font-medium text-slate-600 outline-none transition focus:border-blue-400"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* LIST */}
        <div>
          {loading ? (
            <div className="flex flex-col items-center justify-center px-5 py-16">
              <Loader2 size={26} className="animate-spin text-blue-500" />
              <p className="mt-3 text-sm font-medium text-slate-500">Memuat data pengajuan EO...</p>
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-slate-400">
                <Inbox size={28} />
              </div>
              <h3 className="mt-4 text-sm font-bold text-slate-900">Tidak ada pengajuan ditemukan</h3>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                Belum ada pengajuan yang sesuai dengan kata kunci atau filter status yang dipilih.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredApps.map((app) => {
                const config = getStatusConfig(app.status);
                const StatusIcon = config.icon;
                return (
                  <div key={app.id} className="group p-4 transition hover:bg-slate-50/60 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      {/* LEFT: ORG */}
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${config.soft} ${config.text}`}>
                          <Building2 size={22} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {app.organization_name || "-"}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {app.organization_type || "Jenis organisasi tidak disebutkan"}
                          </p>
                        </div>
                      </div>

                      {/* MIDDLE: APPLICANT */}
                      <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:max-w-md">
                        <div className="flex items-center gap-2 text-xs">
                          <User size={14} className="shrink-0 text-slate-400" />
                          <span className="truncate font-semibold text-slate-700">{getApplicantName(app)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <CalendarDays size={14} className="shrink-0 text-slate-400" />
                          <span className="truncate text-slate-500">{formatTanggal(app.created_at || app.submitted_at)}</span>
                        </div>
                      </div>

                      {/* STATUS */}
                      <div className="flex items-center gap-3 lg:w-40 lg:justify-center">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold ${config.soft} ${config.text} ${config.border}`}>
                          <StatusIcon size={12} />
                          {formatStatus(app.status) || config.label}
                        </span>
                      </div>

                      {/* ACTIONS */}
                      <div className="flex items-center gap-2 lg:justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedApplication(app)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Eye size={14} />
                          Detail
                        </button>
                        {canReview(app.status) && (
                          <>
                            <button
                              type="button"
                              onClick={() => openReview(app, "APPROVED")}
                              disabled={processing}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <CheckCircle2 size={14} />
                              Setujui
                            </button>
                            <button
                              type="button"
                              onClick={() => openReview(app, "REJECTED")}
                              disabled={processing}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
                            >
                              <XCircle size={14} />
                              Tolak
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* FOOTER */}
        {!loading && apps.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Menampilkan {filteredApps.length} dari {apps.length} pengajuan
            </p>
            <p className="text-xs text-slate-400">Data pengajuan Event Organizer</p>
          </div>
        )}
      </section>

      <DetailModal application={selectedApplication} onClose={() => setSelectedApplication(null)} />
      <ReviewModal
        application={reviewApplication}
        action={reviewAction}
        note={reviewNote}
        setNote={setReviewNote}
        processing={processing}
        onClose={closeReview}
        onConfirm={handleReview}
      />
    </div>
  );
}