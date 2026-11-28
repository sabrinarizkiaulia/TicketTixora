"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  Heart, 
  MapPin, 
  CalendarDays, 
  Trash2, 
  LoaderCircle,
  Music
} from "lucide-react";
import { customerApi } from "@/lib/api";
function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export default function CustomerFavoritesPage() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadFavorites() {
    try {
      setLoading(true);
      const result = await customerApi.getFavorites();
      
      const list = result?.favorites || result?.data || [];
      setFavorites(Array.isArray(list) ? list : []);
      
      setError("");
    } catch (err) {
      setError(err.message || "Gagal mengambil data favorit.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFavorites();
  }, []);

  async function removeFavorite(concertId) {
    if (!concertId) return;
    if (!window.confirm("Hapus konser ini dari daftar favorit?")) return;

    try {
      await customerApi.removeFavorite(concertId);
      setFavorites((current) =>
        current.filter((item) => Number(item.concert_id) !== Number(concertId))
      );
    } catch (err) {
      alert(err.message || "Gagal menghapus favorit.");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#F7F6FA]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#7136A5]/10">
          <LoaderCircle className="animate-spin text-[#7136A5]" size={32} />
        </div>
        <p className="text-sm font-medium text-[#858092]">
          Memuat favorit...
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      
      {/* ================= HEADER BARU (Tanpa Koleksi Pribadi & Bintang) ================= */}
      <div className="relative mb-8 overflow-hidden rounded-[32px] bg-gradient-to-br from-[#241332] via-[#3a1c52] to-[#7136A5] p-8 sm:p-10 shadow-2xl shadow-[#7136A5]/20">
        {/* Ornamen Latar */}
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 left-10 h-48 w-48 rounded-full bg-[#A875D4]/20 blur-3xl" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              Konser Favorit
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
              Kumpulan konser yang telah kamu simpan. Temukan kembali keseruan yang menantimu.
            </p>
          </div>
          
          {/* Statistik Ringkas (Kanan) */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-md text-center min-w-[140px]">
              <Music size={22} className="mx-auto mb-2 text-[#D9B7F5]" />
              <p className="text-3xl font-black text-white">{favorites.length}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/50 mt-1">Total Disimpan</p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-600">
          {error}
        </div>
      )}

      {/* ================= KONTEN ================= */}
      {favorites.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#EAE5F0] bg-white px-6 py-20 text-center shadow-sm">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#F7F4FA]">
            <Heart className="text-[#C6A3DE]" size={48} />
          </div>
          <h2 className="mt-6 text-2xl font-bold text-[#241332]">
            Belum ada konser favorit
          </h2>
          <p className="mt-2 text-sm text-[#858092] max-w-md mx-auto">
            Simpan konser yang kamu sukai agar mudah ditemukan kembali. Jelajahi berbagai konser seru dan klik ikon hati untuk menyimpannya.
          </p>
          <Link
            href="/customer/events"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#7136A5] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#7136A5]/20 transition hover:bg-[#5F2D8C]"
          >
            Jelajahi Konser
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {favorites.map((item) => {
            const imageUrl = item.image_url;
            const eventDate = item.event_date;

            return (
              <article
                key={item.favorite_id}
                className="group flex flex-col overflow-hidden rounded-[24px] border border-[#EAE5F0] bg-white transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-[#7136A5]/10"
              >
                {/* Gambar Konser */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F7F4FA]">
                  {imageUrl ? (
                    <img
                      src={
                        imageUrl.startsWith("http")
                          ? imageUrl
                          : `http://localhost:5000${imageUrl}`
                      }
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                      // Mencegah ikon gambar rusak jika URL tidak valid
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  
                  {/* Fallback jika gambar kosong atau error */}
                  <div 
                    className={`absolute inset-0 flex items-center justify-center text-[#C6A3DE] ${imageUrl ? 'hidden' : 'flex'}`}
                  >
                    <Heart size={42} />
                  </div>

                  {/* Badge Genre */}
                  <div className="absolute left-4 top-4 rounded-xl bg-white/95 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-[#7136A5] shadow-sm backdrop-blur-md z-10">
                    {item.genre || "Konser"}
                  </div>
                </div>

                {/* Konten Kartu */}
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="line-clamp-2 text-lg font-extrabold leading-tight text-[#241332] transition-colors group-hover:text-[#7136A5]">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-[#858092]">
                    {item.artist || "Various Artists"}
                  </p>

                  <div className="mt-4 space-y-3 text-xs font-medium text-[#858092]">
                    <p className="flex items-center gap-2.5">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F7F4FA] text-[#7136A5]">
                        <CalendarDays size={14} />
                      </div>
                      {eventDate
                        ? new Date(eventDate).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })
                        : "-"}
                    </p>
                    <p className="flex items-center gap-2.5">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F7F4FA] text-[#7136A5]">
                        <MapPin size={14} />
                      </div>
                      <span className="line-clamp-1">{item.location || item.venue || "-"}</span>
                    </p>
                  </div>

                  {/* Harga & Tombol */}
                  <div className="mt-auto pt-5">
                    <div className="mb-4 flex items-end justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#A19AAA]">
                          Mulai Dari
                        </p>
                        <p className="text-lg font-black text-[#241332]">
                          {formatRupiah(item.price)}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Link
                        href={`/customer/events/${item.concert_id}`}
                        className="flex flex-1 items-center justify-center rounded-xl bg-[#241332] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#7136A5]"
                      >
                        Lihat Konser
                      </Link>
                      <button
                        onClick={() => removeFavorite(item.concert_id)}
                        className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-rose-100 bg-rose-50 text-rose-500 transition hover:border-rose-200 hover:bg-rose-500 hover:text-white"
                        aria-label="Hapus favorit"
                        title="Hapus dari favorit"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}