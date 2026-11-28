
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Ticket,
  Save,
  Send,
  RefreshCw,
  CheckCircle2,
  Info,
  X,
  Coins,
  Layers,
} from "lucide-react";

const initialForm = {
  name: "",
  price: "",
  description: "",
  benefits: "",
  quota: "",
};

const formatRupiah = (value) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
};

export default function ManageTicketPage() {
  const params = useParams();
  const router = useRouter();

  const concertId = params.id;

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // AMBIL KATEGORI TIKET
  // ==========================================

  const fetchCategories = async () => {
    if (!concertId) return;

    try {
      setLoading(true);
      setError("");

      const result = await apiRequest(
        `/ticket-categories/concert/${concertId}`
      );

      setCategories(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setCategories([]);
      setError(err.message || "Gagal mengambil kategori tiket.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (concertId) {
      fetchCategories();
    }
  }, [concertId]);

  // ==========================================
  // INPUT FORM
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  // ==========================================
  // TAMBAH / EDIT KATEGORI
  // ==========================================

  const handleSave = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Nama kategori tiket wajib diisi.");
      return;
    }

    if (form.price === "" || !Number.isFinite(Number(form.price)) || Number(form.price) < 0) {
      setError("Harga tiket tidak valid.");
      return;
    }

    if (
      form.quota === "" ||
      !Number.isInteger(Number(form.quota)) ||
      Number(form.quota) <= 0
    ) {
      setError("Kuota tiket harus berupa angka lebih dari 0.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: form.name.trim(),
        price: Number(form.price),
        description: form.description.trim(),
        benefits: form.benefits.trim(),
        quota: Number(form.quota),
      };

      if (editingId) {
        await apiRequest(`/ticket-categories/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        setSuccess("Kategori tiket berhasil diperbarui.");
      } else {
        await apiRequest("/ticket-categories", {
          method: "POST",
          body: JSON.stringify({
            concert_id: Number(concertId),
            ...payload,
          }),
        });

        setSuccess("Kategori tiket berhasil ditambahkan.");
      }

      resetForm();
      await fetchCategories();
    } catch (err) {
      setError(err.message || "Gagal menyimpan kategori tiket.");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // EDIT KATEGORI
  // ==========================================

  const handleEdit = (category) => {
    setEditingId(category.id);

    setForm({
      name: category.name || "",
      price: String(category.price ?? ""),
      description: category.description || "",
      benefits: category.benefits || "",
      quota: String(category.quota ?? ""),
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ==========================================
  // HAPUS KATEGORI
  // ==========================================

  const handleDelete = async (category) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus kategori ${category.name}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiRequest(`/ticket-categories/${category.id}`, {
        method: "DELETE",
      });

      setSuccess("Kategori tiket berhasil dihapus.");

      if (editingId === category.id) {
        resetForm();
      }

      await fetchCategories();
    } catch (err) {
      setError(
        err.message ||
          "Kategori tidak dapat dihapus. Periksa apakah kategori sudah memiliki transaksi."
      );
    }
  };

  // ==========================================
  // AJUKAN EVENT KE ADMIN
  // ==========================================

  const handleSubmitEvent = async () => {
    setError("");
    setSuccess("");

    if (categories.length === 0) {
      setError(
        "Tambahkan minimal satu kategori tiket sebelum mengajukan event."
      );
      return;
    }

    const totalQuota = categories.reduce(
      (total, category) => total + Number(category.quota || 0),
      0
    );

    if (totalQuota <= 0) {
      setError("Total kuota tiket harus lebih dari 0.");
      return;
    }

    const confirmed = window.confirm(
      "Ajukan event ini kepada Admin untuk ditinjau? Pastikan semua kategori, harga, dan kuota tiket sudah benar."
    );

    if (!confirmed) return;

    try {
      setSubmitting(true);

      const result = await apiRequest(
        `/concerts/${concertId}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: "PENDING_REVIEW",
          }),
        }
      );

      setSuccess(
        result.message || "Event berhasil diajukan kepada Admin."
      );

      alert(
        "Event berhasil diajukan! Sekarang event menunggu pemeriksaan Admin."
      );

      router.push("/organizer/events");
    } catch (err) {
      setError(
        err.message ||
          "Gagal mengajukan event. Pastikan kategori dan kuota tiket sudah lengkap."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // TOTAL DATA
  // ==========================================

  const totalQuota = categories.reduce(
    (total, category) => total + Number(category.quota || 0),
    0
  );

  const totalAvailable = categories.reduce(
    (total, category) =>
      total +
      Number(category.available_quota ?? category.quota ?? 0),
    0
  );

  const totalPrice = categories.length
    ? Math.min(...categories.map((item) => Number(item.price || 0)))
    : 0;

  // ==========================================
  // STYLE
  // ==========================================

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[#C4A46C] focus:bg-white focus:ring-4 focus:ring-[#C4A46C]/15";

  const labelClass =
    "mb-2 block text-sm font-bold text-slate-700";

  // ==========================================
  // TAMPILAN
  // ==========================================

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">

      {/* HEADER */}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <Link
          href="/organizer/events"
          className="mb-4 inline-flex items-center gap-2 text-xs font-bold text-[#7541A6] hover:text-[#5A2D80]"
        >
          <ArrowLeft size={15} />
          Kembali ke Daftar Event
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-black text-[#1A1F2E]">
              Kelola Kategori Tiket
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Atur kategori, harga, deskripsi, keuntungan, dan kuota tiket konser.
            </p>
          </div>

          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F0FA] text-[#7541A6]">
            <Ticket size={28} />
          </div>
        </div>
      </div>

      {/* INFORMASI */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
        <Info size={19} className="mt-0.5 shrink-0 text-blue-600" />
        <div>
          <p className="text-sm font-bold text-blue-900">
            Sebelum mengajukan event
          </p>
          <p className="mt-1 text-xs leading-relaxed text-blue-800">
            Tambahkan minimal satu kategori tiket dan isi kuotanya.
            Setelah itu, kamu dapat mengajukan event untuk diperiksa Admin.
          </p>
        </div>
      </div>

      {/* STATISTIK */}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500">
              Kategori Tiket
            </p>
            <Layers size={20} className="text-[#7541A6]" />
          </div>
          <p className="mt-3 text-2xl font-black text-slate-800">
            {categories.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Total kategori dibuat
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500">
              Total Kuota
            </p>
            <Ticket size={20} className="text-emerald-600" />
          </div>
          <p className="mt-3 text-2xl font-black text-slate-800">
            {totalQuota.toLocaleString("id-ID")}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Seluruh kuota kategori
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500">
              Harga Mulai
            </p>
            <Coins size={20} className="text-amber-600" />
          </div>
          <p className="mt-3 text-xl font-black text-slate-800">
            {categories.length ? formatRupiah(totalPrice) : "-"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Harga kategori termurah
          </p>
        </div>
      </div>

      {/* PESAN */}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <Info size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      {/* FORM KATEGORI */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <div>
            <h2 className="font-black text-slate-800">
              {editingId ? "Edit Kategori Tiket" : "Tambah Kategori Tiket"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Lengkapi informasi kategori tiket konser.
            </p>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="flex items-center gap-1 text-xs font-bold text-red-500 hover:text-red-700"
            >
              <X size={15} />
              Batal Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-5 p-6">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={labelClass}>
                Nama Kategori *
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Contoh: Reguler, VIP, VVIP"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Harga Tiket (Rp) *
              </label>
              <input
                type="number"
                name="price"
                min="0"
                value={form.price}
                onChange={handleChange}
                placeholder="Contoh: 150000"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Kuota Tiket *
              </label>
              <input
                type="number"
                name="quota"
                min="1"
                step="1"
                value={form.quota}
                onChange={handleChange}
                placeholder="Contoh: 500"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Deskripsi
              </label>
              <input
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Deskripsi kategori tiket"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>
              Benefit / Keuntungan
            </label>
            <textarea
              name="benefits"
              value={form.benefits}
              onChange={handleChange}
              rows={3}
              placeholder="Contoh: Akses area khusus, merchandise, dan lainnya."
              className={`${inputClass} resize-y`}
            />
          </div>

          <div className="flex flex-col justify-end gap-3 sm:flex-row">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A0F21] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#35203E] disabled:opacity-60"
            >
              {saving ? (
                <RefreshCw size={17} className="animate-spin" />
              ) : editingId ? (
                <Save size={17} />
              ) : (
                <Plus size={17} />
              )}

              {saving
                ? "Menyimpan..."
                : editingId
                ? "Simpan Perubahan"
                : "Tambah Kategori"}
            </button>
          </div>
        </form>
      </section>

      {/* DAFTAR KATEGORI */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-black text-slate-800">
              Daftar Kategori Tiket
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Kategori tiket yang sudah dibuat untuk event ini.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchCategories}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
              <RefreshCw size={18} className="animate-spin" />
              Memuat kategori tiket...
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-slate-200 py-12 text-center">
              <Ticket size={36} className="mx-auto text-slate-300" />
              <h3 className="mt-3 font-bold text-slate-700">
                Belum Ada Kategori Tiket
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Tambahkan kategori pertama melalui formulir di atas.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {categories.map((category) => (
                <div
                  key={category.id}
                  className="rounded-xl border border-slate-200 p-5 transition hover:border-[#C4A46C]/60 hover:shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-black text-slate-800">
                          {category.name}
                        </h3>

                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">
                          {Number(
                            category.available_quota ?? category.quota ?? 0
                          ).toLocaleString("id-ID")}{" "}
                          tersedia
                        </span>
                      </div>

                      <p className="mt-2 text-xl font-black text-[#7541A6]">
                        {formatRupiah(category.price)}
                      </p>

                      {category.description && (
                        <p className="mt-3 text-sm text-slate-500">
                          {category.description}
                        </p>
                      )}

                      {category.benefits && (
                        <div className="mt-3 rounded-lg bg-slate-50 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Benefit
                          </p>
                          <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                            {category.benefits}
                          </p>
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
                        <span>
                          Total kuota: <strong>{category.quota}</strong>
                        </span>
                        {category.sold_tickets !== undefined && (
                          <span>
                            Terjual: <strong>{category.sold_tickets}</strong>
                          </span>
                        )}
                    </div>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(category)}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-[#C4A46C] hover:text-[#7541A6]"
                      >
                        <Pencil size={14} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(category)}
                        className="flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-bold text-red-500 hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* AJUKAN EVENT */}

      <section className="rounded-2xl border border-[#C4A46C]/30 bg-gradient-to-r from-[#1A0F21] to-[#35203E] p-6 shadow-lg md:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Send size={20} className="text-[#E8D5A7]" />
              <h2 className="text-lg font-black text-white">
                Siap Mengajukan Event?
              </h2>
            </div>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/70">
              Pastikan informasi event dan kategori tiket sudah benar.
              Setelah diajukan, Admin akan memeriksa event sebelum dipublikasikan.
            </p>

            <p className="mt-3 text-xs text-[#E8D5A7]">
              {categories.length} kategori ·{" "}
              {totalAvailable.toLocaleString("id-ID")} tiket tersedia
            </p>
          </div>

          <button
            type="button"
            onClick={handleSubmitEvent}
            disabled={submitting || loading || categories.length === 0}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C4A46C] to-[#E8D5A7] px-7 py-4 text-sm font-black text-[#1A0F21] shadow-lg transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <RefreshCw size={18} className="animate-spin" />
            ) : (
              <Send size={18} />
            )}

            {submitting ? "Mengajukan..." : "Ajukan Event ke Admin"}
          </button>
        </div>
      </section>
    </div>
  );
}
