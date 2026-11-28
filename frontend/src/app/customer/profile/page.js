
"use client";

import { useEffect, useState } from "react";
import { UserRound, Mail, Save, LoaderCircle } from "lucide-react";
import { customerApi } from "@/lib/api";
export default function CustomerProfilePage() {
  const [form, setForm] = useState({ name: "", email: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const result = await customerApi.getProfile();
        const user = result?.user || result?.data?.user || result?.data;

        setForm({
          name: user?.name || "",
          email: user?.email || "",
        });
      } catch (err) {
        setError(err.message || "Gagal mengambil profil.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  function handleChange(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const result = await customerApi.updateProfile(form);
      const updatedUser =
        result?.user || result?.data?.user || result?.data;

      if (updatedUser?.name || updatedUser?.email) {
        setForm({
          name: updatedUser.name || form.name,
          email: updatedUser.email || form.email,
        });
      }

      setMessage(result?.message || "Profil berhasil diperbarui.");
    } catch (err) {
      setError(err.message || "Gagal memperbarui profil.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle className="animate-spin text-purple-700" size={32} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-9 sm:px-6">
      <p className="text-sm font-bold tracking-wider text-purple-700">
        AKUN SAYA
      </p>
      <h1 className="mt-2 text-3xl font-extrabold text-gray-900">
        Profil Customer
      </h1>
      <p className="mt-2 text-gray-500">
        Kelola informasi akun yang kamu gunakan di TicketTixora.
      </p>

      <div className="mt-8 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
            <UserRound size={32} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Informasi Pribadi
            </h2>
            <p className="text-sm text-gray-500">
              Perbarui nama dan email akunmu.
            </p>
          </div>
        </div>

        {message && (
          <div className="mb-5 rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Nama Lengkap
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 focus-within:border-purple-500">
              <UserRound size={18} className="text-gray-400" />
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                className="h-12 w-full bg-transparent text-sm outline-none"
                placeholder="Nama lengkap"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Email
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 focus-within:border-purple-500">
              <Mail size={18} className="text-gray-400" />
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                className="h-12 w-full bg-transparent text-sm outline-none"
                placeholder="Email aktif"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-5">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-purple-700 px-6 py-3 text-sm font-bold text-white hover:bg-purple-800 disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle className="animate-spin" size={17} />
              ) : (
                <Save size={17} />
              )}
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
