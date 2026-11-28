"use client";

import { useEffect, useState } from "react";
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
  Armchair,
} from "lucide-react";
import { eoApi } from "@/lib/api";

export default function ManageCategoriesPage() {
  const [concerts, setConcerts] = useState([]);
  const [selectedConcert, setSelectedConcert] = useState("");
  const [categories, setCategories] = useState([]);
  
  const [loadingConcerts, setLoadingConcerts] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(false);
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

  // 1. Ambil daftar event milik EO
  useEffect(() => {
    async function fetchConcerts() {
      try {
        setLoadingConcerts(true);
        const res = await eoApi.getConcerts();
        const data = res.data || res;
        setConcerts(Array.isArray(data) ? data : []);
        
        // Otomatis pilih event pertama jika ada
        if (data.length > 0) {
          setSelectedConcert(data[0].id);
        }
      } catch (err) {
        setError(err.message || "Gagal memuat daftar event.");
      } finally {
        setLoadingConcerts(false);
      }
    }
    fetchConcerts();
  }, []);

  // 2. Ambil kategori berdasarkan event yang dipilih
  const fetchCategories = async (concertId) => {
    if (!concertId) return;
    try {
      setLoadingCategories(true);
      setError("");
      const res = await eoApi.getCategories(concertId);
      const data = res.data || res;
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Gagal memuat kategori tiket.");
    } finally {
      setLoadingCategories(false);
    }
  };

  useEffect(() => {
    if (selectedConcert) {
      fetchCategories(selectedConcert);
    }
  }, [selectedConcert]);

  // 3. Buka Modal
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

  // 4. Simpan Data
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsSubmitting(true);

    const payload = {
      concert_id: selectedConcert,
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
      fetchCategories(selectedConcert);
    } catch (err) {
      setError(err.message || "Gagal menyimpan kategori.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 5. Hapus Kategori
  const handleDelete = async (id) => {
    if (!window.confirm("Yakin ingin menghapus kategori tiket ini?")) return;
    try {
      setError("");
      setSuccess("");
      await eoApi.deleteCategory(id);
      setSuccess("Kategori berhasil dihapus.");
      fetchCategories(selectedConcert);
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
    <div className="mx-auto max-w-6xl space-y-6 pb-12 pt-6">
      
      {/* HEADER */}
      <div>
        <Link
          href="/organizer/events"
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#7541A6] transition-colors"
        >
          <ArrowLeft size={16} />
          Kembali ke Daftar Event
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Kelola Kategori Tiket
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Pilih event terlebih dahulu, lalu atur kategori tiketnya.
        </p>
      </div>

      {/* PILIH EVENT */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="mb-2 block text-sm font-bold text-slate-700">
          Pilih Event / Konser
        </label>
        {loadingConcerts ? (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="animate-spin" size={16} /> Memuat event...
          </div>
        ) : concerts.length === 0 ? (
          <p className="text-sm text-red-500">Belum ada event yang dibuat.</p>
        ) : (
          <select
            value={selectedConcert}
            onChange={(e) => setSelectedConcert(e.target.value)}
            className="w-full md:w-1/2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[#7541A6] focus:ring-4 focus:ring-[#7541A6]/10"
          >
            {concerts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.status})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* NOTIFIKASI */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          <AlertCircle size={20} className="shrink-0" />
          <p>{error}</p>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={20} className="shrink-0" />
          <p>{success}</p>
        </div>
      )}

      {/* DAFTAR KATEGORI */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Ticket size={20} className="text-[#7541A6]" />
            Daftar Kategori
          </h2>
          <button
            onClick={() => openModal()}
            disabled={!selectedConcert || concerts.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1A0F21] px-4 py-2.5 text-sm font-bold text-[#C4A46C] shadow-md transition hover:bg-[#35213D] disabled:opacity-50"
          >
            <Plus size={16} /> Tambah Kategori
          </button>
        </div>

        {loadingCategories ? (
          <div className="flex justify-center py-10">
            <Loader2 className="animate-spin text-[#7541A6]" size={32} />
          </div>
        ) : categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 text-slate-300">
              <Ticket size={32} />
            </div>
            <p className="text-lg font-bold text-slate-700">Belum ada kategori</p>
            <p className="mt-1 text-sm text-slate-500">
              Tambahkan kategori tiket untuk event ini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-5 transition-all hover:border-[#C29B4F]/50 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-lg font-bold text-slate-900">{cat.name}</h3>
                    <div className="flex gap-1">
                      <button
                        onClick={() => openModal(cat)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition hover:text-[#7541A6]"
                        title="Edit"
                      >
                        <Edit size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(cat.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition hover:text-red-600"
                        title="Hapus"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  <p className="text-xl font-black text-[#7541A6]">
                    {formatRupiah(cat.price)}
                  </p>
                  
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-white p-2 border border-slate-100">
                      <p className="font-semibold text-slate-400">Kuota</p>
                      <p className="font-bold text-slate-800">{cat.quota}</p>
                    </div>
                    <div className="rounded-lg bg-white p-2 border border-slate-100">
                      <p className="font-semibold text-slate-400">Terjual</p>
                      <p className="font-bold text-slate-800">{cat.sold_tickets || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL FORM */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingId ? "Edit Kategori" : "Tambah Kategori"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Nama Kategori <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Reguler, VIP, VVIP"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#7541A6] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Harga (Rp) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="150000"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#7541A6] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    Kuota <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.quota}
                    onChange={(e) => setFormData({ ...formData, quota: e.target.value })}
                    placeholder="500"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#7541A6] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Deskripsi Singkat
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Area berdiri / duduk"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#7541A6] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Benefit
                </label>
                <textarea
                  rows={2}
                  value={formData.benefits}
                  onChange={(e) => setFormData({ ...formData, benefits: e.target.value })}
                  placeholder="Akses masuk, merchandise..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#7541A6] focus:bg-white resize-none"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#7541A6] py-2.5 text-sm font-bold text-white shadow-md hover:bg-[#5E348A] disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}