
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  Ticket,
  Image as ImageIcon,
} from "lucide-react";

import { apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggal } from "@/lib/formatters";

export default function AdminEventDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [event, setEvent] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);

  // ==========================================
  // MENGAMBIL DETAIL EVENT
  // ==========================================
  const fetchDetail = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await apiRequest(`/concerts/my/${id}`);

      if (res && res.success) {
        setEvent(res.data);
        setCategories(res.data.categories || []);
      } else {
        throw new Error(res?.message || "Gagal mengambil detail event.");
      }
    } catch (err) {
      console.error("Gagal mengambil detail event:", err);
      setError(err.message || "Terjadi kesalahan saat mengambil detail event.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchDetail();
    }
  }, [id]);

  // ==========================================
  // UPDATE STATUS EVENT
  // ==========================================
  const handleUpdateStatus = async (status) => {
    const statusLabel = status.replaceAll("_", " ");

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin mengubah status event menjadi ${statusLabel}?`
    );

    if (!confirmed) return;

    setProcessing(true);

    try {
      const res = await apiRequest(`/concerts/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: status,
        }),
      });

      if (res && res.success === false) {
        throw new Error(res.message || "Gagal mengubah status event.");
      }

      alert("Status event berhasil diubah!");

      router.push("/admin/events");
      router.refresh();
    } catch (err) {
      console.error("Gagal mengubah status event:", err);

      alert(
        err.message || "Terjadi kesalahan saat mengubah status event."
      );
    } finally {
      setProcessing(false);
    }
  };

  // ==========================================
  // HELPER URL GAMBAR
  // ==========================================
  const getImgUrl = (path) => {
    if (!path) return "";

    if (
      path.startsWith("http://") ||
      path.startsWith("https://") ||
      path.startsWith("data:")
    ) {
      return path;
    }

    return `http://localhost:5000${path.startsWith("/") ? "" : "/"}${path}`;
  };

  // ==========================================
  // LOADING DAN ERROR
  // ==========================================
  if (loading) {
    return (
      <div className="p-10 text-center text-slate-500">
        Memuat detail event...
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-5xl p-10 text-center">
        <p className="text-red-500 font-semibold">{error}</p>

        <button
          onClick={fetchDetail}
          className="mt-4 rounded-lg bg-[#4F8CFF] px-5 py-2 text-sm font-bold text-white hover:bg-blue-600"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="p-10 text-center text-slate-500">
        Event tidak ditemukan.
      </div>
    );
  }

  // ==========================================
  // TAMPILAN DETAIL EVENT
  // ==========================================
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-14">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <Link
          href="/admin/events"
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-[#4F8CFF]"
        >
          <ArrowLeft size={16} />
          Kembali ke Daftar Event
        </Link>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
              event.status === "PUBLISHED"
                ? "bg-emerald-100 text-emerald-700"
                : event.status === "PENDING_REVIEW"
                ? "bg-amber-100 text-amber-700"
                : event.status === "CANCELLED"
                ? "bg-red-100 text-red-700"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            Status: {(event.status || "-").replaceAll("_", " ")}
          </span>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">

        {/* ================================== */}
        {/* KIRI: POSTER DAN FOTO VENUE */}
        {/* ================================== */}
        <div className="space-y-6">

          {/* POSTER EVENT */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 text-sm font-bold text-[#172033]">
              <ImageIcon size={16} />
              Poster Event
            </div>

            {event.image_url ? (
              <img
                src={getImgUrl(event.image_url)}
                alt={`Poster ${event.title || "Event"}`}
                className="aspect-[3/4] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[3/4] w-full items-center justify-center bg-slate-100 text-sm text-slate-400">
                Tidak ada poster
              </div>
            )}
          </div>

          {/* FOTO VENUE */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 text-sm font-bold text-[#172033]">
              <MapPin size={16} />
              Foto Venue
            </div>

            {event.venue_image ? (
              <img
                src={getImgUrl(event.venue_image)}
                alt="Foto venue"
                className="aspect-video w-full object-cover"
              />
            ) : (
              <div className="flex aspect-video w-full items-center justify-center bg-slate-100 text-sm text-slate-400">
                Tidak ada foto venue
              </div>
            )}
          </div>
        </div>

        {/* ================================== */}
        {/* KANAN: INFORMASI LENGKAP */}
        {/* ================================== */}
        <div className="space-y-6 md:col-span-2">

          {/* INFORMASI EVENT */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h1 className="text-2xl font-black text-[#172033]">
              {event.title}
            </h1>

            <p className="mt-1 text-lg font-semibold text-[#4F8CFF]">
              {event.artist || "-"}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4 text-sm">

              {/* TANGGAL */}
              <div>
                <p className="mb-1 text-slate-500">Tanggal</p>

                <p className="flex items-center gap-2 font-bold text-[#172033]">
                  <CalendarDays size={16} />
                  {formatTanggal(event.event_date)}
                </p>
              </div>

              {/* WAKTU */}
              <div>
                <p className="mb-1 text-slate-500">Waktu</p>

                <p className="flex items-center gap-2 font-bold text-[#172033]">
                  <Clock size={16} />
                  {event.event_time || "-"} - {event.event_time_end || "Selesai"}
                </p>
              </div>

              {/* LOKASI */}
              <div className="col-span-2">
                <p className="mb-1 text-slate-500">Lokasi</p>

                <p className="flex items-center gap-2 font-bold text-[#172033]">
                  <MapPin size={16} />
                  {event.venue || "-"}, {event.location || "-"}
                </p>
              </div>
            </div>

            {/* DESKRIPSI */}
            <div className="mt-6 border-t border-slate-100 pt-4">
              <p className="mb-2 text-slate-500">Deskripsi</p>

              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {event.description || "Tidak ada deskripsi."}
              </p>
            </div>
          </div>

          {/* ================================== */}
          {/* FOTO DENAH VENUE */}
          {/* ================================== */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 flex items-center gap-2 font-bold text-[#172033]">
              <ImageIcon size={18} />
              Foto Denah Venue
            </h3>

            {event.venue_map_image ? (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <img
                  src={getImgUrl(event.venue_map_image)}
                  alt="Denah venue"
                  className="max-h-[400px] w-full bg-slate-50 object-contain"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
                EO tidak mengunggah foto denah.
              </div>
            )}
          </div>

          {/* ================================== */}
          {/* KATEGORI TIKET */}
          {/* ================================== */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 flex items-center gap-2 font-bold text-[#172033]">
              <Ticket size={18} />
              Kategori Tiket
            </h3>

            {categories.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <p className="font-bold text-[#172033]">
                      {cat.name}
                    </p>

                    <p className="mt-1 font-bold text-[#4F8CFF]">
                      {formatRupiah(cat.price)}
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                      Kuota: {cat.quota} tiket
                    </p>

                    {cat.benefits && (
                      <p className="mt-1 text-xs text-slate-500">
                        Benefit: {cat.benefits}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                Belum ada kategori tiket.
              </div>
            )}
          </div>

          {/* ================================== */}
          {/* TOMBOL AKSI REVIEW ADMIN */}
          {/* ================================== */}
          {event.status === "PENDING_REVIEW" && (
            <div className="flex flex-col gap-3 pt-4 sm:flex-row">

              {/* TERIMA DAN PUBLISH */}
              <button
                type="button"
                onClick={() => handleUpdateStatus("PUBLISHED")}
                disabled={processing}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCircle2 size={18} />

                {processing ? "Memproses..." : "Terima & Publish Event"}
              </button>

              {/* TOLAK EVENT */}
              <button
                type="button"
                onClick={() => handleUpdateStatus("CANCELLED")}
                disabled={processing}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-100 py-3 text-sm font-bold text-red-600 transition hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <XCircle size={18} />

                {processing ? "Memproses..." : "Tolak Event"}
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
