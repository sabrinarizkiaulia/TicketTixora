
"use client";

import { useState } from "react";
import { LockKeyhole, Save, LoaderCircle } from "lucide-react";
import { customerApi } from "@/lib/api";
export default function CustomerSettingsPage() {
  const [form, setForm] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function handleChange(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (form.new_password.length < 8) {
      setError("Password baru minimal 8 karakter.");
      return;
    }

    if (form.new_password !== form.confirm_password) {
      setError("Konfirmasi password tidak sama.");
      return;
    }

    try {
      setSaving(true);

      const result = await customerApi.changePassword({
        old_password: form.old_password,
        new_password: form.new_password,
      });

      setMessage(result?.message || "Password berhasil diubah.");

      setForm({
        old_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (err) {
      setError(err.message || "Gagal mengubah password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-9 sm:px-6">
      <p className="text-sm font-bold tracking-wider text-purple-700">
        KEAMANAN AKUN
      </p>
      <h1 className="mt-2 text-3xl font-extrabold text-gray-900">
        Pengaturan Akun
      </h1>
      <p className="mt-2 text-gray-500">
        Kelola keamanan akun TicketTixora milikmu.
      </p>

      <div className="mt-8 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-purple-50 p-3 text-purple-700">
            <LockKeyhole size={22} />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">Ubah Password</h2>
            <p className="text-sm text-gray-500">
              Gunakan password baru yang kuat dan tidak mudah ditebak.
            </p>
          </div>
        </div>

        {message && (
          <div className="mt-6 rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Password Lama
            </label>
            <input
              type="password"
              name="old_password"
              value={form.old_password}
              onChange={handleChange}
              required
              autoComplete="current-password"
              className="h-12 w-full rounded-xl border border-gray-200 px-4 text-sm outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Password Baru
            </label>
            <input
              type="password"
              name="new_password"
              value={form.new_password}
              onChange={handleChange}
              required
              minLength={8}
              autoComplete="new-password"
              className="h-12 w-full rounded-xl border border-gray-200 px-4 text-sm outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Konfirmasi Password Baru
            </label>
            <input
              type="password"
              name="confirm_password"
              value={form.confirm_password}
              onChange={handleChange}
              required
              minLength={8}
              autoComplete="new-password"
              className="h-12 w-full rounded-xl border border-gray-200 px-4 text-sm outline-none focus:border-purple-500"
            />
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
              {saving ? "Menyimpan..." : "Simpan Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
