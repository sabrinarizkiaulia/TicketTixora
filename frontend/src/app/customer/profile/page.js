
"use client";

import { useEffect, useState, useRef } from "react";
import { customerApi } from "@/lib/api";

// ============================================
// SVG ICONS
// ============================================

function UserIcon({ size = 20, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
    </svg>
  );
}

function MailIcon({ size = 20, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

function PhoneIcon({ size = 20, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function CalendarIcon({ size = 20, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function CameraIcon({ size = 24, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

function LoaderIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="animate-spin">
      <path d="M12 2a10 10 0 1 0 10 10" />
    </svg>
  );
}

function CheckCircleIcon({ size = 20, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

// ============================================
// PROFILE PAGE
// ============================================

export default function CustomerProfilePage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    birthDate: "",
    bio: "",
  });

  const [avatar, setAvatar] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fileInputRef = useRef(null);
  const readyRef = useRef(false);
  const lastSavedRef = useRef("");
  const latestFormRef = useRef(form);
  const requestRef = useRef(0);

  // ============================================
  // LOAD PROFILE
  // ============================================

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const result = await customerApi.getProfile();

        const user =
          result?.user ||
          result?.data?.user ||
          result?.data;

        if (!user) {
          throw new Error("Data profil tidak ditemukan.");
        }

        const profile = {
          name: user.name || "",
          email: user.email || "",
          phone: user.phone || "",
          birthDate: user.birthDate
            ? String(user.birthDate).slice(0, 10)
            : "",
          bio: user.bio || "",
        };

        if (!active) return;

        latestFormRef.current = profile;
        lastSavedRef.current = JSON.stringify(profile);

        setForm(profile);
        setAvatar(user.avatar_url || user.avatar || "");

        readyRef.current = true;
      } catch (err) {
        if (active) {
          setError(err.message || "Gagal mengambil profil.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
      readyRef.current = false;
    };
  }, []);

  // ============================================
  // HANDLE FORM CHANGE
  // ============================================

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => {
      const updated = {
        ...previous,
        [name]: value,
      };

      latestFormRef.current = updated;

      return updated;
    });

    setMessage("");
    setError("");
  }

  // ============================================
  // AUTO SAVE PROFILE
  // ============================================

  useEffect(() => {
    if (!readyRef.current) return;

    const currentData = JSON.stringify(form);

    if (currentData === lastSavedRef.current) return;

    const timer = setTimeout(async () => {
      const requestId = ++requestRef.current;

      const dataToSave = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        birthDate: form.birthDate || null,
        bio: form.bio.trim(),
      };

      setSaving(true);
      setMessage("");
      setError("");

      try {
        await customerApi.updateProfile(dataToSave);

        if (requestId !== requestRef.current) return;

        lastSavedRef.current = currentData;

        if (
          JSON.stringify(latestFormRef.current) === currentData
        ) {
          setMessage("Perubahan berhasil disimpan.");
        }
      } catch (err) {
        if (requestId === requestRef.current) {
          setError(err.message || "Gagal menyimpan perubahan.");
        }
      } finally {
        if (requestId === requestRef.current) {
          setSaving(false);
        }
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [form]);

  // ============================================
  // HANDLE IMAGE CHANGE
  // ============================================

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran foto maksimal 5 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      setAvatar(reader.result);
      setMessage("");
      setError(
        "Preview foto berhasil diubah. Foto belum tersimpan permanen ke server."
      );
    };

    reader.onerror = () => {
      setError("Gagal membaca foto.");
    };

    reader.readAsDataURL(file);

    event.target.value = "";
  }

  // ============================================
  // LOADING
  // ============================================

  if (loading) {
    return (
      <div className="flex min-h-[70vh] w-full items-center justify-center bg-transparent">
        <div className="flex flex-col items-center gap-4 text-[#C69AE8]">
          <LoaderIcon size={38} />

          <p className="text-sm font-semibold tracking-wider text-[#BBA5CB]">
            MEMUAT PROFIL...
          </p>
        </div>
      </div>
    );
  }

  // ============================================
  // MAIN PAGE
  // ============================================

  return (
    <div className="min-h-screen w-full bg-transparent px-4 py-8 font-sans sm:px-6 lg:px-10">

      <div className="mx-auto max-w-5xl">

        {/* HEADER */}

        <div className="mb-8">
  <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#a78bca  ]">
    Pengaturan Akun
  </p>

  <h1 className="mt-2 text-3xl font-extrabold text-[#a78bca] sm:text-4xl">
    Profil Saya
  </h1>

  <p className="mt-3 text-sm font-bold text-[#a78bca]">
    Kelola informasi pribadi dan foto profil akun TicketTixora.
  </p>
</div>

        {/* PROFILE CARD */}

        <div className="overflow-hidden rounded-3xl border border-[#493052] bg-[#24152E] shadow-xl shadow-black/20">

          {/* PROFILE HEADER */}

          <div className="relative overflow-hidden border-b border-[#493052] bg-gradient-to-br from-[#382044] to-[#24152E] p-6 sm:p-9">

            <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-purple-500/10 blur-[80px]" />

            <div className="relative z-10 flex flex-col items-center gap-6 sm:flex-row">

              {/* PROFILE PHOTO */}

              <div className="group relative shrink-0">

                <div className="h-32 w-32 overflow-hidden rounded-full border-4 border-[#70418D] bg-[#382044] shadow-lg sm:h-36 sm:w-36">

                  {avatar ? (
                    <img
                      src={avatar}
                      alt="Foto Profil"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#C69AE8]">
                      <UserIcon size={58} />
                    </div>
                  )}

                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 flex items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition duration-300 group-hover:opacity-100 focus:opacity-100"
                  title="Ganti Foto Profil"
                >
                  <CameraIcon size={30} />
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageChange}
                  className="hidden"
                />

                <div className="absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#24152E] bg-emerald-500 text-white">
                  <CheckCircleIcon size={17} />
                </div>

              </div>

              {/* NAME AND EMAIL */}

              <div className="text-center sm:text-left">

                <h2 className="text-2xl font-extrabold text-white">
                  {form.name || "Nama Belum Diisi"}
                </h2>

                <p className="mt-2 flex items-center justify-center gap-2 text-sm text-[#BBA5CB] sm:justify-start">
                  <MailIcon size={16} />
                  {form.email || "Email belum diisi"}
                </p>

                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#79518F] bg-[#382044] px-4 py-2 text-xs font-bold text-[#D8B4F0]">
                  <UserIcon size={14} />
                  Customer TicketTixora
                </div>

              </div>

            </div>
          </div>

          {/* FORM CONTENT */}

          <div className="p-6 sm:p-9">

            {/* SAVE STATUS */}

            <div className="mb-8 flex items-center justify-between gap-3 rounded-xl border border-[#493052] bg-[#30203B] px-4 py-4">

              <div>
                <p className="text-sm font-bold text-white">
                  Informasi Profil
                </p>

                <p className="mt-1 text-xs text-[#BBA5CB]">
                  Perubahan data disimpan secara otomatis.
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2 text-xs font-bold">

                {saving ? (
                  <>
                    <LoaderIcon size={16} />
                    <span className="text-[#C69AE8]">
                      Menyimpan...
                    </span>
                  </>
                ) : error ? (
                  <span className="text-rose-400">
                    Perlu diperiksa
                  </span>
                ) : message ? (
                  <>
                    <CheckCircleIcon
                      size={17}
                      className="text-emerald-400"
                    />
                    <span className="text-emerald-400">
                      Tersimpan
                    </span>
                  </>
                ) : (
                  <span className="text-[#A98AB9]">
                    Siap
                  </span>
                )}

              </div>
            </div>

            {/* ERROR */}

            {error && (
              <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
                {error}
              </div>
            )}

            {/* SUCCESS */}

            {message && !saving && !error && (
              <div className="mb-6 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                {message}
              </div>
            )}

            {/* FORM */}

            <div className="space-y-6">

              {/* NAME AND EMAIL */}

              <div className="grid gap-5 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#D8B4F0]">
                    Nama Lengkap
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-[#493052] bg-[#1D0F26] px-4 transition focus-within:border-[#A76BC9] focus-within:ring-2 focus-within:ring-purple-500/20">

                    <UserIcon
                      size={18}
                      className="shrink-0 text-[#B887DC]"
                    />

                    <input
                      type="text"
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Masukkan nama lengkap"
                      className="h-12 w-full bg-transparent text-sm text-white outline-none placeholder:text-[#80698D]"
                    />

                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#D8B4F0]">
                    Alamat Email
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-[#493052] bg-[#1D0F26] px-4 transition focus-within:border-[#A76BC9] focus-within:ring-2 focus-within:ring-purple-500/20">

                    <MailIcon
                      size={18}
                      className="shrink-0 text-[#B887DC]"
                    />

                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="Masukkan email aktif"
                      className="h-12 w-full bg-transparent text-sm text-white outline-none placeholder:text-[#80698D]"
                    />

                  </div>
                </div>

              </div>

              {/* PHONE AND BIRTH DATE */}

              <div className="grid gap-5 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#D8B4F0]">
                    Nomor Telepon
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-[#493052] bg-[#1D0F26] px-4 transition focus-within:border-[#A76BC9] focus-within:ring-2 focus-within:ring-purple-500/20">

                    <PhoneIcon
                      size={18}
                      className="shrink-0 text-[#B887DC]"
                    />

                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+62 812 3456 7890"
                      className="h-12 w-full bg-transparent text-sm text-white outline-none placeholder:text-[#80698D]"
                    />

                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#D8B4F0]">
                    Tanggal Lahir
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-[#493052] bg-[#1D0F26] px-4 transition focus-within:border-[#A76BC9] focus-within:ring-2 focus-within:ring-purple-500/20">

                    <CalendarIcon
                      size={18}
                      className="shrink-0 text-[#B887DC]"
                    />

                    <input
                      type="date"
                      name="birthDate"
                      value={form.birthDate}
                      onChange={handleChange}
                      className="h-12 w-full bg-transparent text-sm text-white outline-none [color-scheme:dark]"
                    />

                  </div>
                </div>

              </div>

              {/* BIO */}

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#D8B4F0]">
                  Bio Singkat
                </label>

                <textarea
                  name="bio"
                  value={form.bio}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Ceritakan sedikit tentang dirimu..."
                  className="w-full resize-none rounded-xl border border-[#493052] bg-[#1D0F26] p-4 text-sm text-white outline-none transition placeholder:text-[#80698D] focus:border-[#A76BC9] focus:ring-2 focus:ring-purple-500/20"
                />

              </div>

            </div>

          </div>
        </div>

        {/* INFORMATION CARD */}

        <div className="mt-6 rounded-2xl border border-[#493052] bg-[#24152E] p-5">

          <div className="flex items-start gap-4">

            <div className="mt-0.5 shrink-0 text-[#C69AE8]">
              <MailIcon size={21} />
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#D8B4F0]">
                Informasi Penting
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-[#BBA5CB]">
                Pastikan alamat email dan nomor telepon yang kamu masukkan aktif.
                Informasi tersebut digunakan untuk mengirimkan tiket dan notifikasi
                penting terkait pesanan TicketTixora.
              </p>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
