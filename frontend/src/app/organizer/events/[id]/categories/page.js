"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Edit,
  Trash2,
  AlertCircle,
  Ticket,
  ArrowLeft,
  X,
  Loader2,
  CheckCircle2,
  Users,
  Armchair,
} from "lucide-react";
import { eoApi } from "@/lib/api"; // Pastikan eoApi sudah punya fungsi getCategories, create, update, delete

export default function ManageCategoriesPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.id;

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // State untuk Modal Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    quota: "",
    description: "",
    benefits: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. Ambil kategori tiket berdasarkan ID Event
  const fetchCategories = async () => {
    if (!eventId) return;
    try {
      setLoading(true);
      setError("");
      const res = await eoApi.getCategories(eventId);
      const data = res.data || res;
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Gagal memuat kategori tiket.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [eventId]);

  // 2. Buka Modal (Tambah / Edit)
  const openModal = (category = null) => {
    setSuccess("");
    setError("");
    if (category) {
      setEditingId(category.id);
      setFormData({
        name: category.name || "",
        price: category.price || "",
        quota: category.quota || "",
        description: category.description || "",
        benefits: category.benefits || "",
      });
    } else {
      setEditingId(null);
      setFormData({ name: "", price: "", quota: "", description: "", benefits: "" });
    }
    setIsModalOpen(true);
  };

  // 3. Simpan Data (Submit)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsSubmitting(true);

    const payload = {
      concert_id: eventId,
      name: formData.name,
      price: Number(formData.price),
      quota: Number(formData.quota),
      description: formData.description,
      benefits: formData.benefits,
    };

    try {
      if (editingId) {
        await eoApi.updateCategory(editingId, payload);
        setSuccess("Kategori berhasil diperbarui.");
      } else {
        await eoApi.createCategory(payload);
        setSuccess("Kategori baru berhasil ditambahkan.");
      }
      setIsModalOpen(false);
      fetchCategories(); // Refresh data
    } catch (err) {
      setError(err.message || "Gagal menyimpan kategori.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 4. Hapus Kategori
  const handleDelete = async (id) => {
    if (!window.confirm("Yakin ingin menghapus kategori tiket ini? Pastikan belum ada tiket yang terjual di kategori ini.")) return;
    
    try {
      setError("");
      setSuccess("");
      await eoApi.deleteCategory(id);
      setSuccess("Kategori berhasil dihapus.");
      fetchCategories();
    } catch (err) {
      setError(err.message || "Gagal menghapus kategori.");
    }
  };

  const formatRupiah = (value) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(value) || 0);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12 pt-6">
      
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href={`/organizer/events/${eventId}`}
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#7541A6] transition-colors"
          >
            <ArrowLeft size={16} />
            Kembali ke Detail Event
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Kelola Kategori Tiket
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Atur harga, kuota, dan benefit untuk setiap kategori tiket event ini.
          </p>
        </div>
        
        <button
          onClick={() => openModal()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A0F21] px-5 py-3 text-sm font-bold text-[#C4A46C] shadow-lg shadow-[#1A0F21]/20 transition-all hover:bg-[#35213D] hover:-translate-y-0.5"
        >
          <Plus size={18} /> Tambah Kategori
        </button>
      </div>

      {/* NOTIFIKASI */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 shadow-sm animate-in fade-in">
          <AlertCircle size={20} className="shrink-0" />
          <p className="font-medium">{error}</p>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 shadow-sm animate-in fade-in">
          <CheckCircle2 size={20} className="shrink-0" />
          <p className="font-medium">{success}</p>
        </div>
      )}

      {/* DAFTAR KATEGORI */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-[#7541A6]" size={40} />
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-slate-50 text-slate-300">
            <Ticket size={36} />
          </div>
          <h3 className="text-xl font-bold text-slate-800">Belum ada kategori</h3>
          <p className="mt-2 text-sm text-slate-500 max-w-sm mx-auto">
            Tambahkan kategori tiket pertama Anda (seperti Reguler, VIP, atau VVIP) agar pengunjung bisa mulai membeli tiket.
          </p>
          <button
            onClick={() => openModal()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#7541A6] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-[#5E348A] transition"
          >
            <Plus size={18} /> Buat Kategori Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#C29B4F]/50 hover:shadow-lg hover:shadow-[#C29B4F]/10"
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#A8843E]">
                      Kategori Tiket
                    </span>
                    <h3 className="text-xl font-black text-slate-900 mt-1">{cat.name}</h3>
                    <p className="text-lg font-bold text-[#7541A6] mt-1">
                      {formatRupiah(cat.price)}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                    <Armchair size={20} />
                  </div>
                </div>

                {/* Statistik Kategori */}
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold text-slate-500">Kuota</p>
                    <p className="text-lg font-black text-slate-800">{cat.quota}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3">
                    <p className="text-[11px] font-semibold text-emerald-600">Terjual</p>
                    <p className="text-lg font-black text-emerald-700">{cat.sold_tickets || 0}</p>
                  </div>
                </div>

                {cat.benefits && (
                  <div className="mt-4">
                    <p className="text-xs font-semibold text-slate-500 mb-1">Benefit:</p>
                    <p className="text-sm text-slate-600 line-clamp-2">{cat.benefits}</p>
                  </div>
                )}
              </div>

              {/* Tombol Aksi */}
              <div className="mt-6 flex gap-2 border-t border-slate-100 pt-4">
                <button
                  onClick={() => openModal(cat)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-50 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                >
                  <Edit size={15} /> Edit
                </button>
                <button
                  onClick={() => handleDelete(cat.id)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-50 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                >
                  <Trash2 size={15} /> Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL FORM (TAMBAH / EDIT) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50">
              <h3 className="text-lg font-bold text-slate-900">
                {editingId ? "Edit Kategori" : "Tambah Kategori Baru"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">
                  Nama Kategori <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Reguler, VIP, VVIP"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#7541A6] focus:bg-white focus:ring-4 focus:ring-[#7541A6]/10"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">
                    Harga (Rp) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="150000"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#7541A6] focus:bg-white focus:ring-4 focus:ring-[#7541A6]/10"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">
                    Kuota <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.quota}
                    onChange={(e) => setFormData({ ...formData, quota: e.target.value })}
                    placeholder="500"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#7541A6] focus:bg-white focus:ring-4 focus:ring-[#7541A6]/10"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">
                  Deskripsi Singkat
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Contoh: Area berdiri tanpa nomor kursi"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#7541A6] focus:bg-white focus:ring-4 focus:ring-[#7541A6]/10"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-bold text-slate-700">
                  Benefit Tiket
                </label>
                <textarea
                  rows={3}
                  value={formData.benefits}
                  onChange={(e) => setFormData({ ...formData, benefits: e.target.value })}
                  placeholder="Akses masuk, merchandise, area khusus..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#7541A6] focus:bg-white focus:ring-4 focus:ring-[#7541A6]/10 resize-none"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#7541A6] py-3 text-sm font-bold text-white shadow-md shadow-[#7541A6]/20 transition hover:bg-[#5E348A] disabled:opacity-70"
                >
                  {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : "Simpan Kategori"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}