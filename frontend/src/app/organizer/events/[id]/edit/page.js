
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { apiRequest } from "@/lib/api";

const SERVER_URL = "http://localhost:5000";

const genres = [
  "Pop", "Rock", "Indie", "Jazz", "EDM",
  "Dangdut", "K-Pop", "R&B", "Metal",
  "Festival", "Lainnya",
];

const initialForm = {
  title: "",
  artist: "",
  genre: "",
  location: "",
  venue: "",
  description: "",
  event_date: "",
  event_time: "",
  price: "0",
  ticket_url: "",
  source_url: "",
};

function getImageUrl(image) {
  if (!image) return "";

  if (image.startsWith("http")) return image;

  return `${SERVER_URL}${image.startsWith("/") ? "" : "/"}${image}`;
}

function formatDateInput(value) {
  if (!value) return "";

  if (/^\d{4}-\d{2}-\d{2}/.test(String(value))) {
    return String(value).slice(0, 10);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatTimeInput(value) {
  if (!value) return "";

  return String(value).slice(0, 5);
}

export default function EditEventPage() {
  const params = useParams();
  const router = useRouter();

  const eventId = params.id;

  const [form, setForm] = useState(initialForm);
  const [poster, setPoster] = useState(null);
  const [preview, setPreview] = useState("");
  const [oldImage, setOldImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!eventId) return;

    let active = true;

    const fetchEvent = async () => {
      try {
        setLoading(true);
        setError("");

        const result = await apiRequest(`/concerts/my/${eventId}`);

        const event = result.data?.concert || result.data;

        if (!event || !event.id) {
          throw new Error("Data event tidak ditemukan.");
        }

        if (!active) return;

        setForm({
          title: event.title || "",
          artist: event.artist || "",
          genre: event.genre || "",
          location: event.location || "",
          venue: event.venue || "",
          description: event.description || "",
          event_date: formatDateInput(event.event_date),
          event_time: formatTimeInput(event.event_time),
          price: String(event.price ?? 0),
          ticket_url: event.ticket_url || "",
          source_url: event.source_url || "",
        });

        setOldImage(getImageUrl(event.image_url));
      } catch (err) {
        if (active) {
          setError(err.message || "Gagal mengambil data event.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchEvent();

    return () => {
      active = false;
    };
  }, [eventId]);

  useEffect(() => {
    if (!poster) {
      setPreview("");
      return;
    }

    const imageUrl = URL.createObjectURL(poster);
    setPreview(imageUrl);

    return () => URL.revokeObjectURL(imageUrl);
  }, [poster]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handlePosterChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("File poster harus berupa gambar.");
      e.target.value = "";
      return;
    }

    setError("");
    setPoster(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim()) {
      setError("Judul konser wajib diisi.");
      return;
    }

    if (!form.artist.trim()) {
      setError("Nama artis wajib diisi.");
      return;
    }

    if (!form.location.trim()) {
      setError("Lokasi konser wajib diisi.");
      return;
    }

    if (!form.event_date) {
      setError("Tanggal konser wajib diisi.");
      return;
    }

    if (
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) < 0
    ) {
      setError("Harga konser tidak valid.");
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        formData.append(key, value);
      });

      if (poster) {
        formData.append("image", poster);
      }

      const result = await apiRequest(`/concerts/${eventId}`, {
        method: "PUT",
        body: formData,
      });

      alert(result.message || "Event berhasil diperbarui.");

      router.push("/organizer/events");
    } catch (err) {
      setError(err.message || "Gagal memperbarui event.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100";

  const labelClass =
    "block text-sm font-semibold text-slate-700 mb-2";

  return (
    <DashboardShell
      allowedRoles={["EO"]}
      title="Edit Event"
      description="Perbarui informasi event konser kamu."
    >
      <div className="max-w-5xl mx-auto space-y-6">

        <div>
          <Link
            href="/organizer/events"
            className="text-sm text-purple-600 font-semibold hover:text-purple-700"
          >
            ← Kembali ke Daftar Event
          </Link>

          <h2 className="text-2xl font-bold text-slate-800 mt-4">
            Edit Event
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Ubah informasi konser yang sudah kamu buat.
          </p>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <div className="w-9 h-9 border-4 border-purple-100 border-t-purple-600 rounded-full animate-spin mx-auto" />
            <p className="text-sm text-slate-500 mt-4">
              Mengambil data event...
            </p>
          </div>
        ) : error && !form.title ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <div className="text-4xl mb-3">⚠️</div>

            <h3 className="font-bold text-slate-800">
              Event tidak dapat dibuka
            </h3>

            <p className="text-sm text-red-500 mt-2">{error}</p>

            <Link
              href="/organizer/events"
              className="inline-flex mt-5 bg-purple-600 text-white px-5 py-3 rounded-xl text-sm font-semibold"
            >
              Kembali ke Daftar Event
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* INFORMASI UTAMA */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
              <div className="mb-6">
                <h3 className="text-lg font-bold text-slate-800">
                  Informasi Konser
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Perbarui informasi dasar konser.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>
                    Judul Konser *
                  </label>
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Nama Artis *
                  </label>
                  <input
                    name="artist"
                    value={form.artist}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Genre Musik
                  </label>
                  <select
                    name="genre"
                    value={form.genre}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">Pilih genre musik</option>
                    {genres.map((genre) => (
                      <option key={genre} value={genre}>
                        {genre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    Harga Awal Tiket (Rp)
                  </label>
                  <input
                    type="number"
                    name="price"
                    min="0"
                    value={form.price}
                    onChange={handleChange}
                    className={inputClass}
                  />
                  <p className="text-xs text-slate-400 mt-2">
                    Harga kategori tiket tetap diatur secara terpisah.
                  </p>
                </div>
              </div>
            </section>

            {/* WAKTU DAN LOKASI */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
              <div className="mb-6">
                <h3 className="text-lg font-bold text-slate-800">
                  Waktu dan Lokasi
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Perbarui jadwal dan tempat konser.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>
                    Tanggal Konser *
                  </label>
                  <input
                    type="date"
                    name="event_date"
                    value={form.event_date}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Jam Konser
                  </label>
                  <input
                    type="time"
                    name="event_time"
                    value={form.event_time}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Kota / Lokasi *
                  </label>
                  <input
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Nama Venue
                  </label>
                  <input
                    name="venue"
                    value={form.venue}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* DESKRIPSI */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
              <h3 className="text-lg font-bold text-slate-800">
                Deskripsi Konser
              </h3>
              <p className="text-sm text-slate-500 mt-1 mb-5">
                Informasi yang akan dibaca calon penonton.
              </p>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={6}
                className={`${inputClass} resize-y`}
                placeholder="Tuliskan deskripsi konser..."
              />
            </section>

            {/* POSTER */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
              <h3 className="text-lg font-bold text-slate-800">
                Poster Konser
              </h3>
              <p className="text-sm text-slate-500 mt-1 mb-5">
                Unggah poster baru jika ingin mengganti poster lama.
              </p>

              <div className="grid md:grid-cols-[1fr_220px] gap-6">
                <div>
                  <label className={labelClass}>
                    Upload Poster Baru
                  </label>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePosterChange}
                    className="w-full text-sm text-slate-600 file:mr-4 file:py-3 file:px-4 file:rounded-xl file:border-0 file:bg-purple-50 file:text-purple-700 file:font-semibold hover:file:bg-purple-100"
                  />

                  {poster && (
                    <button
                      type="button"
                      onClick={() => setPoster(null)}
                      className="text-sm text-red-500 font-semibold mt-3"
                    >
                      Batalkan poster baru
                    </button>
                  )}
                </div>

                <div className="h-56 bg-slate-50 border border-dashed border-slate-300 rounded-xl overflow-hidden flex items-center justify-center">
                  {preview || oldImage ? (
                    <img
                      src={preview || oldImage}
                      alt="Poster konser"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-center text-slate-400">
                      <div className="text-4xl mb-2">🖼️</div>
                      <p className="text-xs">Belum ada poster</p>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* LINK TAMBAHAN */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
              <h3 className="text-lg font-bold text-slate-800">
                Informasi Tambahan
              </h3>
              <p className="text-sm text-slate-500 mt-1 mb-5">
                Link berikut bersifat opsional.
              </p>

              <div className="space-y-5">
                <div>
                  <label className={labelClass}>
                    Link Tiket
                  </label>
                  <input
                    type="url"
                    name="ticket_url"
                    value={form.ticket_url}
                    onChange={handleChange}
                    placeholder="https://contoh.com/tiket"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Link Sumber Informasi
                  </label>
                  <input
                    type="url"
                    name="source_url"
                    value={form.source_url}
                    onChange={handleChange}
                    placeholder="https://contoh.com/informasi"
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* TOMBOL */}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
              <Link
                href="/organizer/events"
                className="px-6 py-3 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold text-center hover:bg-slate-50"
              >
                Batal
              </Link>

              <button
                type="submit"
                disabled={saving}
                className="px-7 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed transition"
              >
                {saving ? "Menyimpan Perubahan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardShell>
  );
}
