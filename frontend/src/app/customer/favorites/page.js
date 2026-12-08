
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Heart,
  MapPin,
  CalendarDays,
  Trash2,
  LoaderCircle,
  Music,
  ArrowUpRight,
  Ticket,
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
        current.filter(
          (item) => Number(item.concert_id) !== Number(concertId)
        )
      );
    } catch (err) {
      alert(err.message || "Gagal menghapus favorit.");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-transparent">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-purple-500/20 bg-[#1e162b]">
          <LoaderCircle
            className="animate-spin text-[#a78bfa]"
            size={32}
          />
        </div>
        <p className="text-sm font-medium text-slate-400">
          Memuat favorit...
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

      {/* HEADER */}
      <div className="relative mb-10 overflow-hidden rounded-[28px] border border-purple-500/20 bg-gradient-to-br from-[#241b33] via-[#1e162b] to-[#2a1f3d] p-7 shadow-xl shadow-black/10 sm:p-9">

        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#6d3fc9]/20 blur-3xl" />
        <div className="absolute -bottom-24 left-10 h-48 w-48 rounded-full bg-[#4c2a8c]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-purple-400/20 bg-[#2a1f3d] px-3 py-1.5 text-xs font-bold tracking-wider text-[#a78bfa]">
              <Heart size={13} />
              KOLEKSI FAVORIT
            </div>

            <h1 className="text-3xl font-black tracking-tight text-[#6d3fc9] sm:text-4xl">
              Konser Favorit
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-400 sm:text-base">
              Kumpulan konser yang telah kamu simpan. Temukan kembali
              keseruan yang menantimu.
            </p>
          </div>

          {/* STATISTIK */}
          <div className="shrink-0">
            <div className="flex min-w-[165px] items-center gap-4 rounded-2xl border border-purple-500/20 bg-[#2a1f3d]/80 p-5 shadow-lg backdrop-blur-md">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#6d3fc9]/20 text-[#a78bfa]">
                <Music size={24} />
              </div>

              <div>
                <p className="text-3xl font-black leading-none text-[#d8b4fe]">
                  {favorites.length}
                </p>
                <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Total Disimpan
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="mb-6 rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm font-semibold text-rose-300">
          {error}
        </div>
      )}

      {/* KONTEN */}
      {favorites.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-purple-500/25 bg-[#1e162b] px-6 py-20 text-center shadow-sm">

          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-purple-500/20 bg-[#2a1f3d]">
            <Heart className="text-[#a78bfa]" size={46} />
          </div>

          <h2 className="mt-6 text-2xl font-bold text-[#6d3fc9]">
            Belum ada konser favorit
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
            Simpan konser yang kamu sukai agar mudah ditemukan kembali.
            Jelajahi berbagai konser seru dan klik ikon hati untuk
            menyimpannya.
          </p>

          <Link
            href="/customer/events"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#6d3fc9] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-900/20 transition hover:bg-[#4c2a8c]"
          >
            Jelajahi Konser
            <ArrowUpRight size={17} />
          </Link>
        </div>
      ) : (
        <>
          {/* JUDUL DAFTAR */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#6d3fc9]">
                Koleksi Konser
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Konser yang sudah kamu simpan
              </p>
            </div>

            <div className="rounded-xl border border-purple-500/20 bg-[#1e162b] px-4 py-2 text-xs font-bold text-[#a78bfa]">
              {favorites.length} Konser
            </div>
          </div>

          {/* GRID CARD */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

            {favorites.map((item) => {
              const imageUrl = item.image_url;
              const eventDate = item.event_date;

              return (
                <article
                  key={item.favorite_id}
                  className="group relative flex flex-col overflow-hidden rounded-[26px] border border-purple-500/20 bg-[#1e162b] shadow-lg shadow-black/10 transition-all duration-500 hover:-translate-y-2 hover:border-purple-400/40 hover:shadow-2xl hover:shadow-purple-950/30"
                >

                  {/* POSTER */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#2a1f3d]">

                    {imageUrl ? (
                      <img
                        src={
                          imageUrl.startsWith("http")
                            ? imageUrl
                            : `http://localhost:5000${imageUrl}`
                        }
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                        onError={(e) => {
                          e.target.style.display = "none";
                          e.target.nextSibling.style.display = "flex";
                        }}
                      />
                    ) : null}

                    {/* FALLBACK GAMBAR */}
                    <div
                      className={`absolute inset-0 items-center justify-center bg-gradient-to-br from-[#2a1f3d] to-[#1e162b] text-[#a78bfa] ${
                        imageUrl ? "hidden" : "flex"
                      }`}
                    >
                      <div className="flex flex-col items-center gap-2">
                        <Music size={42} />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                          Poster Konser
                        </span>
                      </div>
                    </div>

                    {/* OVERLAY */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#130e1c]/80 via-transparent to-black/10 opacity-80 transition-opacity duration-500 group-hover:opacity-100" />

                    {/* BADGE GENRE */}
                    <div className="absolute left-4 top-4 rounded-xl border border-purple-300/20 bg-[#1e162b]/90 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-[#d8b4fe] shadow-lg backdrop-blur-md">
                      {item.genre || "Konser"}
                    </div>

                    {/* ICON FAVORIT */}
                    <div className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-rose-400/20 bg-[#1e162b]/85 text-rose-400 shadow-lg backdrop-blur-md">
                      <Heart size={18} className="fill-rose-500" />
                    </div>

                    {/* ARTIST DI ATAS GAMBAR */}
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-xs font-semibold text-white/80">
                        {item.artist || "Various Artists"}
                      </p>
                    </div>

                  </div>

                  {/* ISI CARD */}
                  <div className="flex flex-1 flex-col p-5">

                    {/* JUDUL */}
                    <h2 className="line-clamp-2 min-h-[48px] text-lg font-extrabold leading-snug text-[#d8b4fe] transition-colors duration-300 group-hover:text-[#a78bfa]">
                      {item.title}
                    </h2>

                    {/* INFORMASI */}
                    <div className="mt-5 space-y-3">

                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-purple-500/15 bg-[#2a1f3d] text-[#a78bfa]">
                          <CalendarDays size={16} />
                        </div>

                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            Tanggal Acara
                          </p>
                          <p className="mt-0.5 truncate text-xs font-semibold text-slate-300">
                            {eventDate
                              ? new Date(eventDate).toLocaleDateString(
                                  "id-ID",
                                  {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                  }
                                )
                              : "-"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-purple-500/15 bg-[#2a1f3d] text-[#a78bfa]">
                          <MapPin size={16} />
                        </div>

                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            Lokasi
                          </p>
                          <p className="mt-0.5 truncate text-xs font-semibold text-slate-300">
                            {item.location || item.venue || "-"}
                          </p>
                        </div>
                      </div>

                    </div>

                    {/* GARIS PEMISAH */}
                    <div className="my-5 border-t border-purple-500/15" />

                    {/* HARGA */}
                    <div className="mb-5">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                        Mulai Dari
                      </p>

                      <p className="mt-1 text-xl font-black tracking-tight text-[#d8b4fe]">
                        {formatRupiah(item.price)}
                      </p>
                    </div>

                    {/* TOMBOL */}
                    <div className="mt-auto flex gap-2">

                      <Link
                        href={`/customer/events/${item.concert_id}`}
                        className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#4c2a8c] px-3 text-sm font-bold text-white shadow-md shadow-purple-950/20 transition-all duration-300 hover:bg-[#6d3fc9]"
                      >
                        <Ticket size={16} />
                        Lihat Konser
                        <ArrowUpRight size={15} />
                      </Link>

                      <button
                        onClick={() => removeFavorite(item.concert_id)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-400 transition-all duration-300 hover:border-rose-500 hover:bg-rose-500 hover:text-white"
                        aria-label="Hapus favorit"
                        title="Hapus dari favorit"
                      >
                        <Trash2 size={17} />
                      </button>

                    </div>

                  </div>
                </article>
              );
            })}

          </div>
        </>
      )}
    </div>
  );
}
