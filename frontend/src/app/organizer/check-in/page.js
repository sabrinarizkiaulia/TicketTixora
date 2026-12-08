"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Html5Qrcode,
  Html5QrcodeSupportedFormats,
} from "html5-qrcode";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Upload,
  Keyboard,
  RefreshCw,
  Ticket,
  UserRound,
  ScanLine,
  History,
  ShieldCheck,
  LoaderCircle,
  Search,
  Image as ImageIcon,
  Crown,
  Sparkles,
  BadgeCheck,
  CalendarDays,
  ArrowUpRight,
  Clock3,
  Users,
  Scan,
  ChevronDown,
  ShieldAlert,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

const SCANNER_ID = "ticket-tixora-qr-reader";

function normalizeQrValue(rawValue) {
  const value = String(rawValue || "").trim();

  if (!value) {
    throw new Error("QR Code tidak berisi data.");
  }

  try {
    const parsed = JSON.parse(value);

    const token =
      parsed.qr_token ||
      parsed.qrToken ||
      parsed.token ||
      parsed.ticket_code ||
      parsed.ticketCode;

    if (token) return String(token).trim();
  } catch {}

  try {
    const url = new URL(value);

    const token =
      url.searchParams.get("qr_token") ||
      url.searchParams.get("qrToken") ||
      url.searchParams.get("token") ||
      url.searchParams.get("ticket_code") ||
      url.searchParams.get("ticketCode");

    if (token) return token.trim();
  } catch {}

  return value;
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function ResultCard({ result }) {
  if (!result) return null;

  const successful = result.success === true;

  return (
    <div
      className={`overflow-hidden rounded-2xl border shadow-sm ${
        successful
          ? "border-emerald-200 bg-emerald-50"
          : "border-rose-200 bg-rose-50"
      }`}
    >
      <div className="flex items-start gap-4 p-5">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
            successful
              ? "bg-emerald-100 text-emerald-700"
              : "bg-rose-100 text-rose-700"
          }`}
        >
          {successful ? (
            <CheckCircle2 size={25} />
          ) : (
            <XCircle size={25} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`text-base font-bold ${
                successful ? "text-emerald-800" : "text-rose-800"
              }`}
            >
              {successful ? "Check-in Berhasil" : "Check-in Ditolak"}
            </h3>

            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                successful
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-rose-100 text-rose-700"
              }`}
            >
              {successful ? "Verified" : "Rejected"}
            </span>
          </div>

          <p
            className={`mt-1 text-sm leading-6 ${
              successful ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {result.message}
          </p>
        </div>
      </div>

      {result.data && (
        <div className="border-t border-[#E9DFC7] bg-[#FFFEFA] p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5EBD2] text-[#9A741D]">
              <Ticket size={16} />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#8B7355]">
                Informasi Peserta
              </p>
              <p className="text-[11px] text-[#A3947A]">
                Detail tiket yang telah diperiksa
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-[#9B8A70]">Nama Peserta</p>
              <p className="mt-1 font-semibold text-[#352817]">
                {result.data.attendee_name || "-"}
              </p>
            </div>

            <div>
              <p className="text-xs text-[#9B8A70]">Kode Tiket</p>
              <p className="mt-1 break-all font-mono text-sm font-semibold text-[#352817]">
                {result.data.ticket_code || "-"}
              </p>
            </div>

            <div>
              <p className="text-xs text-[#9B8A70]">Nama Konser</p>
              <p className="mt-1 font-semibold text-[#352817]">
                {result.data.concert_title || "-"}
              </p>
            </div>

            <div>
              <p className="text-xs text-[#9B8A70]">Kategori Tiket</p>
              <p className="mt-1 font-semibold text-[#352817]">
                {result.data.category_name || "-"}
              </p>
            </div>

            <div className="sm:col-span-2">
              <p className="text-xs text-[#9B8A70]">Waktu Check-in</p>
              <p className="mt-1 font-semibold text-[#352817]">
                {formatDate(result.data.checked_in_at)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, description, icon: Icon, variant }) {
  const styles = {
    dark: {
      icon: "bg-[#F4E7C7] text-[#8B681C]",
      accent: "bg-[#D5B66B]",
    },
    success: {
      icon: "bg-emerald-50 text-emerald-700",
      accent: "bg-emerald-500",
    },
    danger: {
      icon: "bg-rose-50 text-rose-600",
      accent: "bg-rose-400",
    },
  };

  const style = styles[variant] || styles.dark;

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-[#EAE1CE] bg-white p-5 shadow-[0_4px_18px_rgba(61,43,16,0.035)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(61,43,16,0.08)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#98876C]">
            {label}
          </p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-[#382A17]">
            {value}
          </p>

          <p className="mt-1 text-xs text-[#A99A81]">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${style.icon}`}>
          <Icon size={21} />
        </div>
      </div>

      <div className="absolute bottom-0 left-0 h-[3px] w-full bg-[#F5F0E5]">
        <div className={`h-full w-1/3 rounded-r-full ${style.accent}`} />
      </div>
    </div>
  );
}

export default function OrganizerCheckInPage() {
  const scannerRef = useRef(null);
  const processingRef = useRef(false);
  const fileInputRef = useRef(null);

  const [cameraRunning, setCameraRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [manualCode, setManualCode] = useState("");
  const [selectedFileName, setSelectedFileName] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  const [concerts, setConcerts] = useState([]);
  const [selectedConcert, setSelectedConcert] = useState("");

  const stopCamera = useCallback(async () => {
    const scanner = scannerRef.current;

    if (!scanner) {
      setCameraRunning(false);
      return;
    }

    try {
      if (scanner.getState() === 2) {
        await scanner.stop();
      }
    } catch (err) {
      console.warn("Gagal menghentikan kamera:", err);
    }

    try {
      scanner.clear();
    } catch {}

    scannerRef.current = null;
    setCameraRunning(false);
  }, []);

  const fetchConcerts = useCallback(async () => {
    try {
      const response = await apiRequest("/eo/concerts");

      const data = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response)
          ? response
          : [];

      setConcerts(data);
    } catch (err) {
      console.error("Gagal mengambil konser EO:", err);
    }
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      setLoadingLogs(true);

      const query = selectedConcert
        ? `?concert_id=${encodeURIComponent(selectedConcert)}`
        : "";

      const response = await apiRequest(`/eo/scan-logs${query}`);

      setLogs(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      console.error("Gagal mengambil riwayat check-in:", err);
    } finally {
      setLoadingLogs(false);
    }
  }, [selectedConcert]);

  useEffect(() => {
    fetchConcerts();
  }, [fetchConcerts]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current;

      if (scanner) {
        try {
          if (scanner.getState() === 2) {
            scanner.stop().catch(() => {});
          }
        } catch {}
      }
    };
  }, []);

  const processTicket = useCallback(
    async (rawValue) => {
      if (processingRef.current) return;

      processingRef.current = true;
      setLoading(true);
      setError("");
      setResult(null);

      try {
        const ticketValue = normalizeQrValue(rawValue);
        const isTicketCode = /^TIX-/i.test(ticketValue);

        const body = {
          ...(isTicketCode
            ? { ticket_code: ticketValue }
            : { qr_token: ticketValue }),
          ...(selectedConcert
            ? { concert_id: Number(selectedConcert) }
            : {}),
        };

        const response = await apiRequest("/eo/scan", {
          method: "POST",
          body,
        });

        setResult({
          success: response?.success === true,
          message: response?.message || "Check-in berhasil diproses.",
          data: response?.data || null,
        });

        setManualCode("");
        await fetchLogs();
      } catch (err) {
        const responseData = err?.response?.data;

        setResult({
          success: false,
          message:
            responseData?.message ||
            err.message ||
            "Tiket gagal diverifikasi.",
          data: responseData?.data || null,
        });

        await fetchLogs();
      } finally {
        setLoading(false);

        setTimeout(() => {
          processingRef.current = false;
        }, 1200);
      }
    },
    [selectedConcert, fetchLogs]
  );

  const startCamera = async () => {
    try {
      setError("");
      setResult(null);

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Browser tidak mendukung kamera. Gunakan HTTPS atau localhost."
        );
      }

      await stopCamera();

      const scanner = new Html5Qrcode(SCANNER_ID, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });

      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        async (decodedText) => {
          if (processingRef.current) return;

          await stopCamera();
          await processTicket(decodedText);
        },
        () => {}
      );

      setCameraRunning(true);
    } catch (err) {
      console.error("Camera error:", err);

      setError(
        err?.message ||
          "Kamera tidak dapat dibuka. Periksa izin kamera browser."
      );

      await stopCamera();
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setResult(null);
    setSelectedFileName(file.name);

    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar QR, misalnya PNG, JPG, atau WEBP.");
      event.target.value = "";
      return;
    }

    try {
      setUploading(true);
      await stopCamera();

      const scanner = new Html5Qrcode(SCANNER_ID, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });

      const decodedText = await scanner.scanFile(file, true);

      await scanner.clear();

      await processTicket(decodedText);
    } catch (err) {
      console.error("QR image scan error:", err);

      setError(
        "QR Code tidak terbaca dari gambar. Pastikan gambar jelas, tidak terpotong, dan QR terlihat utuh."
      );
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleManualSubmit = async (event) => {
    event.preventDefault();

    if (!manualCode.trim()) {
      setError("Masukkan kode tiket atau QR Token terlebih dahulu.");
      return;
    }

    await stopCamera();
    await processTicket(manualCode.trim());
  };

  const successCount = logs.filter(
    (item) => item.scan_result === "SUCCESS"
  ).length;

  const failedCount = logs.filter(
    (item) => item.scan_result !== "SUCCESS"
  ).length;

  const totalScans = logs.length;

  return (
    <main className="min-h-screen bg-[#F8F6F0] px-4 py-7 text-[#382A17] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1440px] space-y-7">

        {/* HEADER */}
        <section className="relative isolate overflow-hidden rounded-[28px] bg-[#302416] shadow-[0_18px_50px_rgba(48,36,22,0.14)]">
          <div className="absolute inset-0 bg-gradient-to-br from-[#302416] via-[#49371D] to-[#8A6829]" />

          <div className="absolute -right-24 -top-36 h-[390px] w-[390px] rounded-full border border-[#D9BC75]/20" />
          <div className="absolute -right-12 -top-24 h-[290px] w-[290px] rounded-full border border-[#D9BC75]/20" />
          <div className="absolute -right-2 -top-12 h-[190px] w-[190px] rounded-full border border-[#D9BC75]/20" />

          <div className="absolute bottom-[-100px] left-[35%] h-[240px] w-[240px] rounded-full bg-[#D5B66B]/10 blur-[75px]" />

          <div className="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-center lg:p-11">
            <div className="max-w-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D9BC75]/30 bg-white/[0.07] px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.19em] text-[#E8D39B]">
                <Crown size={14} />
                TicketTixora Organizer
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[42px]">
                Check-in Peserta
                <span className="mt-1 block font-serif font-normal italic text-[#E2C77E]">
                  Make every entry seamless.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-7 text-[#E8DFCD]/75 sm:text-base">
                Kelola kedatangan peserta dengan proses verifikasi tiket
                yang cepat, aman, dan tercatat secara otomatis.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-3.5 py-2 text-xs text-[#F1E7D2]">
                  <ShieldCheck size={15} className="text-[#DCC17D]" />
                  Secure Verification
                </div>

                <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-3.5 py-2 text-xs text-[#F1E7D2]">
                  <ScanLine size={15} className="text-[#DCC17D]" />
                  QR Scanner
                </div>
              </div>
            </div>

            <div className="hidden lg:flex lg:items-center lg:justify-center">
              <div className="relative flex h-48 w-48 items-center justify-center rounded-full border border-[#E1C77F]/30 bg-white/[0.04]">
                <div className="absolute inset-4 rounded-full border border-[#E1C77F]/20" />
                <div className="absolute inset-9 rounded-full border border-[#E1C77F]/20" />

                <div className="flex h-24 w-24 items-center justify-center rounded-[28px] border border-[#E1C77F]/30 bg-gradient-to-br from-[#C9A653] to-[#826021] text-white shadow-[0_12px_40px_rgba(0,0,0,0.25)]">
                  <Scan size={43} strokeWidth={1.4} />
                </div>

                <Sparkles
                  size={21}
                  className="absolute right-5 top-7 text-[#E8D39B]"
                />
                <Sparkles
                  size={15}
                  className="absolute bottom-8 left-5 text-[#E8D39B]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* STATISTIK */}
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Total Pemindaian"
            value={totalScans}
            description="Seluruh aktivitas scan"
            icon={ScanLine}
            variant="dark"
          />

          <StatCard
            label="Check-in Berhasil"
            value={successCount}
            description="Tiket berhasil diverifikasi"
            icon={CheckCircle2}
            variant="success"
          />

          <StatCard
            label="Check-in Ditolak"
            value={failedCount}
            description="Tiket gagal diverifikasi"
            icon={ShieldAlert}
            variant="danger"
          />
        </section>

        {/* FILTER KONSER */}
        <section className="rounded-2xl border border-[#E9E0CF] bg-white p-5 shadow-[0_4px_20px_rgba(61,43,16,0.035)] sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5EBD2] text-[#947020]">
                <CalendarDays size={21} />
              </div>

              <div>
                <h2 className="font-bold text-[#382A17]">
                  Konteks Pemeriksaan
                </h2>
                <p className="mt-1 text-xs leading-5 text-[#A0937C]">
                  Pilih event agar verifikasi tiket lebih terarah.
                </p>
              </div>
            </div>

            <div className="relative w-full md:max-w-[390px]">
              <select
                value={selectedConcert}
                onChange={(event) => setSelectedConcert(event.target.value)}
                className="w-full appearance-none rounded-xl border border-[#E9E0CF] bg-[#FCFAF5] px-4 py-3.5 pr-11 text-sm font-medium text-[#49371D] outline-none transition hover:border-[#C7A65C] focus:border-[#B68B32] focus:ring-4 focus:ring-[#C9A653]/10"
              >
                <option value="">Semua konser milik saya</option>

                {concerts.map((concert) => (
                  <option key={concert.id} value={concert.id}>
                    {concert.title}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={17}
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#A38A55]"
              />
            </div>
          </div>
        </section>

        {/* AREA UTAMA */}
        <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_0.8fr]">

          {/* SCANNER */}
          <section className="overflow-hidden rounded-[26px] border border-[#E9E0CF] bg-white shadow-[0_6px_25px_rgba(61,43,16,0.04)]">
            <div className="flex items-center justify-between border-b border-[#F0EBDD] px-5 py-5 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5EBD2] text-[#947020]">
                  <ScanLine size={22} />
                </div>

                <div>
                  <h2 className="font-bold text-[#382A17]">
                    Ticket Scanner
                  </h2>
                  <p className="mt-1 text-xs text-[#A0937C]">
                    Scan QR atau verifikasi kode tiket
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${
                  cameraRunning
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-[#F5F2EA] text-[#9A896C]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    cameraRunning ? "animate-pulse bg-emerald-500" : "bg-[#B9AA8F]"
                  }`}
                />
                {cameraRunning ? "Camera Active" : "Standby"}
              </span>
            </div>

            <div className="space-y-6 p-5 sm:p-7">

              {/* AREA KAMERA */}
              <div className="relative overflow-hidden rounded-[22px] border border-[#E7DEC9] bg-[#F8F6F0] p-3">
                <div
                  id={SCANNER_ID}
                  className="min-h-[300px] overflow-hidden rounded-[16px]"
                />

                {!cameraRunning && (
                  <div className="pointer-events-none absolute inset-3 flex flex-col items-center justify-center rounded-[16px] bg-[#F8F6F0] px-5 text-center">
                    <div className="relative flex h-20 w-20 items-center justify-center rounded-[26px] border border-[#E8D9B5] bg-gradient-to-br from-[#F8F0DE] to-[#EDE0BF] text-[#9A741D]">
                      <Camera size={34} strokeWidth={1.5} />

                      <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#F8F6F0] bg-white text-[#9A741D]">
                        <ScanLine size={14} />
                      </span>
                    </div>

                    <h3 className="mt-5 text-base font-bold text-[#49371D]">
                      Siap Memindai Tiket
                    </h3>

                    <p className="mt-2 max-w-[300px] text-xs leading-6 text-[#A0937C]">
                      Aktifkan kamera untuk membaca QR Code peserta secara
                      langsung melalui perangkat.
                    </p>

                    <div className="mt-5 flex items-center gap-2 rounded-full border border-[#E9E0CF] bg-white px-3 py-2 text-[10px] font-semibold text-[#9A896C]">
                      <ShieldCheck size={13} />
                      Secure QR Recognition
                    </div>
                  </div>
                )}
              </div>

              {/* TOMBOL SCAN */}
              <div className="grid gap-3 sm:grid-cols-2">
                {!cameraRunning ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    disabled={loading || uploading}
                    className="group flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#A67D28] to-[#80601F] px-5 py-3.5 text-sm font-bold text-white shadow-[0_6px_15px_rgba(133,98,30,0.18)] transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Camera size={18} />
                    Aktifkan Kamera
                    <ArrowUpRight
                      size={15}
                      className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-rose-700"
                  >
                    <CameraOff size={18} />
                    Matikan Kamera
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading || uploading}
                  className="flex items-center justify-center gap-2.5 rounded-xl border border-[#E7DEC9] bg-[#FCFAF5] px-5 py-3.5 text-sm font-bold text-[#80601F] transition hover:border-[#C7A65C] hover:bg-[#F9F2E3] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {uploading ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <Upload size={18} />
                  )}
                  Upload Gambar QR
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              {selectedFileName && (
                <div className="flex items-center gap-3 rounded-xl border border-[#E9E0CF] bg-[#FCFAF5] p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F5EBD2] text-[#947020]">
                    <ImageIcon size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#A0937C]">
                      File Terpilih
                    </p>
                    <p className="mt-1 break-all text-xs font-semibold text-[#49371D]">
                      {selectedFileName}
                    </p>
                  </div>

                  <BadgeCheck size={18} className="shrink-0 text-emerald-600" />
                </div>
              )}

              {/* PEMISAH */}
              <div className="flex items-center gap-4">
                <div className="h-px flex-1 bg-[#EDE7DA]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B0A184]">
                  Or enter manually
                </span>
                <div className="h-px flex-1 bg-[#EDE7DA]" />
              </div>

              {/* INPUT MANUAL */}
              <form onSubmit={handleManualSubmit} className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-bold text-[#49371D]">
                  <Keyboard size={16} className="text-[#A27D2D]" />
                  Kode Tiket / QR Token
                </label>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Ticket
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-[#B0A184]"
                    />

                    <input
                      value={manualCode}
                      onChange={(event) => setManualCode(event.target.value)}
                      placeholder="Masukkan kode tiket atau token..."
                      className="w-full rounded-xl border border-[#E9E0CF] bg-[#FCFAF5] py-3.5 pl-11 pr-4 text-sm text-[#49371D] outline-none transition placeholder:text-[#B8AD99] focus:border-[#B68B32] focus:bg-white focus:ring-4 focus:ring-[#C9A653]/10"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || uploading || !manualCode.trim()}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#302416] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#59421F] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? (
                      <LoaderCircle size={17} className="animate-spin" />
                    ) : (
                      <Search size={17} />
                    )}
                    Verifikasi
                  </button>
                </div>

                <p className="text-[11px] leading-5 text-[#A0937C]">
                  Masukkan kode tiket yang tertera pada e-ticket peserta
                  apabila kamera tidak dapat digunakan.
                </p>
              </form>

              {/* ERROR */}
              {error && (
                <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  <AlertTriangle size={19} className="mt-0.5 shrink-0" />
                  <p className="leading-6">{error}</p>
                </div>
              )}

              {/* LOADING */}
              {loading && (
                <div className="flex items-center gap-3 rounded-xl border border-[#E9DDBF] bg-[#FBF6E9] p-4 text-sm text-[#87651F]">
                  <LoaderCircle size={19} className="animate-spin" />
                  <div>
                    <p className="font-bold">Memverifikasi tiket...</p>
                    <p className="mt-0.5 text-xs text-[#A28A5C]">
                      Menghubungkan ke server TicketTixora
                    </p>
                  </div>
                </div>
              )}

              {result && <ResultCard result={result} />}
            </div>
          </section>

          {/* PANEL SAMPING */}
          <aside className="space-y-5">

            {/* KEAMANAN */}
            <section className="overflow-hidden rounded-[24px] border border-[#E9E0CF] bg-white shadow-[0_5px_22px_rgba(61,43,16,0.035)]">
              <div className="border-b border-[#F0EBDD] p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <ShieldCheck size={22} />
                  </div>

                  <div>
                    <h2 className="font-bold text-[#382A17]">
                      Sistem Keamanan
                    </h2>
                    <p className="mt-1 text-xs text-[#A0937C]">
                      Proteksi proses verifikasi tiket
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-5 p-5 sm:p-6">
                {[
                  {
                    title: "Pembayaran Terverifikasi",
                    desc: "Hanya tiket dengan pesanan berstatus PAID yang dapat digunakan.",
                  },
                  {
                    title: "Validasi Kepemilikan",
                    desc: "EO hanya dapat memeriksa tiket dari konser miliknya.",
                  },
                  {
                    title: "Anti Double Check-in",
                    desc: "Tiket yang sudah digunakan tidak dapat dipakai kembali.",
                  },
                  {
                    title: "Pencatatan Otomatis",
                    desc: "Setiap aktivitas pemeriksaan tercatat pada riwayat scan.",
                  },
                ].map((item, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                      <BadgeCheck size={17} />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-[#49371D]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#A0937C]">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* PANDUAN */}
            <section className="relative isolate overflow-hidden rounded-[24px] bg-gradient-to-br from-[#382A17] via-[#55401F] to-[#806126] p-6 text-white shadow-[0_12px_30px_rgba(61,43,16,0.12)]">
              <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full border border-[#E4CB8B]/20" />
              <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full border border-[#E4CB8B]/20" />

              <div className="relative">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E4CB8B]/25 bg-white/10 text-[#E8D39B]">
                  <Ticket size={22} />
                </div>

                <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E8D39B]">
                  Quick Guide
                </p>

                <h3 className="mt-2 text-xl font-bold">
                  Panduan Check-in
                </h3>

                <p className="mt-2 text-xs leading-6 text-[#E9DFC9]/70">
                  Ikuti langkah berikut untuk memastikan proses masuk
                  peserta berjalan lancar.
                </p>

                <div className="mt-6 space-y-5">
                  {[
                    "Pilih konser yang akan diperiksa.",
                    "Scan QR atau upload gambar QR peserta.",
                    "Tunggu hasil validasi dari server.",
                    "Pastikan hasil berhasil sebelum peserta masuk.",
                  ].map((step, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D9BC75]/35 bg-[#D9BC75]/10 text-xs font-bold text-[#E8D39B]">
                        {index + 1}
                      </div>

                      <p className="pt-1 text-xs leading-5 text-[#F3EAD8]/90">
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* INFO */}
            <section className="rounded-[22px] border border-[#E9E0CF] bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5EBD2] text-[#947020]">
                  <Users size={20} />
                </div>

                <div>
                  <p className="text-sm font-bold text-[#49371D]">
                    Event Organizer
                  </p>
                  <p className="mt-1 text-xs text-[#A0937C]">
                    Panel manajemen kedatangan peserta
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>

        {/* RIWAYAT */}
        <section className="overflow-hidden rounded-[26px] border border-[#E9E0CF] bg-white shadow-[0_6px_25px_rgba(61,43,16,0.04)]">
          <div className="flex flex-col justify-between gap-4 border-b border-[#F0EBDD] p-5 sm:flex-row sm:items-center sm:px-7 sm:py-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5EBD2] text-[#947020]">
                <History size={22} />
              </div>

              <div>
                <h2 className="font-bold text-[#382A17]">
                  Riwayat Check-in
                </h2>
                <p className="mt-1 text-xs text-[#A0937C]">
                  Rekap aktivitas verifikasi tiket peserta
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={fetchLogs}
              disabled={loadingLogs}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E9E0CF] bg-[#FCFAF5] px-4 py-2.5 text-xs font-bold text-[#80601F] transition hover:border-[#C7A65C] hover:bg-[#F9F2E3] disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loadingLogs ? "animate-spin" : ""}
              />
              Perbarui Riwayat
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b border-[#F0EBDD] bg-[#FCFAF5] px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2 rounded-lg border border-[#E9E0CF] bg-white px-3 py-2">
              <ScanLine size={14} className="text-[#9A741D]" />
              <span className="text-xs font-semibold text-[#6E5A39]">
                {totalScans} aktivitas
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2">
              <CheckCircle2 size={14} className="text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-700">
                {successCount} berhasil
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2">
              <XCircle size={14} className="text-rose-600" />
              <span className="text-xs font-semibold text-rose-700">
                {failedCount} ditolak
              </span>
            </div>
          </div>

          {loadingLogs ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-3">
              <LoaderCircle size={25} className="animate-spin text-[#A67D28]" />
              <p className="text-sm font-medium text-[#A0937C]">
                Memuat riwayat check-in...
              </p>
            </div>
          ) : logs.length === 0 ? (
            <div className="flex min-h-[250px] flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F7F2E7] text-[#B39A61]">
                <History size={29} />
              </div>

              <p className="mt-4 font-bold text-[#49371D]">
                Belum Ada Riwayat Check-in
              </p>

              <p className="mt-2 max-w-sm text-xs leading-6 text-[#A0937C]">
                Aktivitas pemeriksaan tiket akan ditampilkan di bagian ini
                setelah proses scan dilakukan.
              </p>

              <button
                type="button"
                onClick={fetchLogs}
                className="mt-5 rounded-xl border border-[#E9E0CF] bg-white px-4 py-2.5 text-xs font-bold text-[#80601F] transition hover:bg-[#F9F2E3]"
              >
                Muat Ulang
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-[#F8F5ED] text-[10px] uppercase tracking-[0.14em] text-[#98876C]">
                  <tr>
                    <th className="px-6 py-4 font-bold">Peserta</th>
                    <th className="px-6 py-4 font-bold">Kode Tiket</th>
                    <th className="px-6 py-4 font-bold">Konser</th>
                    <th className="px-6 py-4 font-bold">Hasil Verifikasi</th>
                    <th className="px-6 py-4 font-bold">Waktu Scan</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0EBDD]">
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      className="transition-colors hover:bg-[#FCFAF5]"
                    >
                      <td className="whitespace-nowrap px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5EBD2] text-[#947020]">
                            <UserRound size={17} />
                          </div>

                          <div>
                            <p className="font-semibold text-[#49371D]">
                              {log.attendee_name || "-"}
                            </p>
                            <p className="mt-0.5 text-[10px] text-[#A0937C]">
                              Peserta konser
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="rounded-lg bg-[#F8F5ED] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#70562B]">
                          {log.ticket_code || "-"}
                        </span>
                      </td>

                      <td className="max-w-[200px] px-6 py-4">
                        <p className="truncate font-medium text-[#6E5A39]">
                          {log.concert_title || "-"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold ${
                            log.scan_result === "SUCCESS"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {log.scan_result === "SUCCESS" ? (
                            <CheckCircle2 size={12} />
                          ) : (
                            <XCircle size={12} />
                          )}
                          {log.scan_result || "-"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-6 py-4">
                        <div className="flex items-center gap-2 text-xs text-[#98876C]">
                          <Clock3 size={14} />
                          {formatDate(log.created_at)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loadingLogs && logs.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-[#F0EBDD] bg-[#FCFAF5] px-5 py-4 text-[11px] text-[#A0937C] sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <p>
                Menampilkan {logs.length} aktivitas pemeriksaan.
              </p>

              <p className="flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-emerald-600" />
                Data riwayat berasal dari server
              </p>
            </div>
          )}
        </section>

        <footer className="pb-3 text-center text-[10px] tracking-wide text-[#B0A184]">
          TICKETTIXORA · ORGANIZER CHECK-IN MANAGEMENT
        </footer>
      </div>
    </main>
  );
}