"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search, MapPin, CalendarDays, Heart, LoaderCircle, AlertCircle,
  Ticket, Sparkles, ArrowRight, Music2, ImageIcon, X
} from "lucide-react";
import { customerApi } from "@/lib/api";import { API_BASE } from "@/lib/api";

const SERVER_URL = API_BASE.replace(/\/api\/?$/, "");
const genres = ["", "Pop", "Rock", "Indie", "Jazz", "EDM", "Festival"];

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value || 0));
}
function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}
function getImageUrl(path) {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${SERVER_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
function resolveImage(concert) {
  return getImageUrl(concert.image_url || concert.image || concert.poster || concert.cover || concert.thumbnail || concert.poster_url || concert.imageUrl || concert.banner || concert.foto || concert.gambar || null);
}
function getList(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.concerts)) return result.concerts;
  if (Array.isArray(result?.data?.concerts)) return result.data.concerts;
  return [];
}

// --- KOMPONEN KARTU ---
function ConcertCard({ concert, isFavorite, toggleFavorite, favoriteLoading, onHover, onLeave, isHovered, isAnyHovered }) {
  const imageUrl = resolveImage(concert);

  return (
    <article
      onMouseEnter={() => onHover(concert.id)}
      onMouseLeave={onLeave}
      // Menerapkan class dinamis berdasarkan state hover
      className={`group relative aspect-[3/4] overflow-hidden rounded-[2rem] bg-[#1E112B] shadow-xl transition-all duration-700 ease-out cursor-pointer
        ${isHovered ? "scale-105 shadow-2xl shadow-purple-900/50 z-20" : ""}
        ${isAnyHovered && !isHovered ? "scale-95 opacity-40 blur-[4px] grayscale-[50%]" : "opacity-100"}
      `}
    >
      {/* CAHAYA NEON GLOW (Hanya muncul saat hover) */}
      <div className={`absolute -inset-2 bg-gradient-to-r from-purple-600 via-pink-500 to-purple-600 rounded-[2.2rem] blur-2xl z-0 pointer-events-none transition-opacity duration-700 ${isHovered ? "opacity-60" : "opacity-0"}`} />

      {/* GAMBAR */}
      <div className="absolute inset-0 z-10 overflow-hidden rounded-[2rem]">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={concert.title || "Poster konser"}
            className={`h-full w-full object-cover transition-transform duration-700 ${isHovered ? "scale-110" : "scale-100"}`}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = "none";
              const ph = e.currentTarget.parentElement?.querySelector("[data-placeholder]");
              if (ph) ph.style.display = "flex";
            }}
          />
        ) : null}

        <div data-placeholder style={{ display: imageUrl ? "none" : "flex" }} className="absolute inset-0 h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-purple-200 to-purple-100 text-purple-400">
          <ImageIcon size={52} />
          <span className="text-xs font-semibold uppercase tracking-wider">No Image</span>
        </div>

        {/* Overlay Gelap */}
        <div className={`absolute inset-0 bg-gradient-to-t from-[#0F0518] via-[#0F0518]/40 to-transparent transition-opacity duration-700 ${isHovered ? "opacity-100" : "opacity-80"}`} />
      </div>

      {/* BADGE GENRE */}
      <span className={`absolute left-5 top-5 z-30 rounded-full bg-white/10 backdrop-blur-md border border-white/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white shadow-lg transition-transform duration-500 ${isHovered ? "-translate-y-1" : ""}`}>
        {concert.genre || "Music Event"}
      </span>

      {/* TOMBOL FAVORIT */}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); toggleFavorite(concert); }}
        disabled={favoriteLoading === concert.id}
        className="absolute right-5 top-5 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-md border border-white/20 transition-all duration-300 hover:scale-110 hover:bg-white/30 active:scale-95 disabled:opacity-50"
      >
        {favoriteLoading === concert.id ? (
          <LoaderCircle size={18} className="animate-spin text-white" />
        ) : (
          <Heart size={18} className={`transition-all duration-300 ${isFavorite ? "scale-110 fill-rose-500 text-rose-500 drop-shadow-[0_0_10px_rgba(244,63,94,0.8)]" : "text-white"}`} />
        )}
      </button>

      {/* KONTEN TEKS BAWAH */}
      <div className={`absolute inset-x-0 bottom-0 z-30 flex flex-col gap-3 p-6 transition-all duration-500 ${isHovered ? "translate-y-0 opacity-100" : "translate-y-2 opacity-90"}`}>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-300">
          <CalendarDays size={14} /> {formatDate(concert.event_date)}
        </div>
        <div>
          <h2 className="line-clamp-2 text-2xl font-black leading-tight text-white drop-shadow-md">{concert.title || "Untitled Concert"}</h2>
        </div>
        {/* Tombol detail muncul halus saat hover */}
        <div className={`overflow-hidden transition-all duration-500 ${isHovered ? "max-h-20 opacity-100 mt-2" : "max-h-0 opacity-0 mt-0"}`}>
           <Link href={`/customer/events/${concert.id}`} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#1E112B] shadow-lg hover:bg-slate-200">
              Detail Event <ArrowRight size={16} />
           </Link>
        </div>
      </div>
    </article>
  );
}

export default function CustomerEventsPage() {
  const [concerts, setConcerts] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [favoriteLoading, setFavoriteLoading] = useState(null);
  const [message, setMessage] = useState("");

  // State hover (menyimpan ID card yang sedang di-hover)
  const [hoveredId, setHoveredId] = useState(null);

  const loadConcerts = useCallback(async (filters = {}) => {
    try {
      setLoading(true);
      setMessage("");
      const query = new URLSearchParams();
      if (filters.search?.trim()) query.set("search", filters.search.trim());
      if (filters.genre) query.set("genre", filters.genre);
      if (filters.location?.trim()) query.set("location", filters.location.trim());
      const result = await customerApi.getConcerts(query.toString());
      setConcerts(getList(result));
    } catch (error) {
      setConcerts([]);
      setMessage(error.message || "Gagal mengambil daftar konser.");
    } finally {
      setLoading(false);
    }
  }, []);

  async function loadFavorites() {
    try {
      const result = await customerApi.getFavorites();
      setFavorites(getList(result));
    } catch (error) {
      setFavorites([]);
    }
  }

  useEffect(() => {
    loadConcerts();
    loadFavorites();
  }, [loadConcerts]);

  async function handleSearch(event) {
    event.preventDefault();
    await loadConcerts({ search, genre, location });
  }

  function isFavorite(concertId) {
    return favorites.some((item) => {
      const favoriteId = item.concert_id ?? item.concert?.id ?? item.id;
      return Number(favoriteId) === Number(concertId);
    });
  }

  async function toggleFavorite(concert) {
    if (favoriteLoading === concert.id) return;
    try {
      setFavoriteLoading(concert.id);
      if (isFavorite(concert.id)) {
        await customerApi.removeFavorite(concert.id);
        setFavorites((current) => current.filter((item) => {
          const favoriteId = item.concert_id ?? item.concert?.id ?? item.id;
          return Number(favoriteId) !== Number(concert.id);
        }));
      } else {
        await customerApi.addFavorite(concert.id);
        setFavorites((current) => [...current, { concert_id: concert.id }]);
      }
    } catch (error) {
      alert(error.message || "Gagal memperbarui favorit.");
    } finally {
      setFavoriteLoading(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 bg-[#F7F6FA] min-h-screen relative">
      
      {/* HEADER & SEARCH BAR */}
      <div className={`transition-all duration-700 ${hoveredId ? "opacity-50 blur-[2px]" : "opacity-100"}`}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7136A5]/10 px-3 py-1 text-xs font-bold tracking-wider text-[#7136A5]">
              <Sparkles size={13} /> TEMUKAN ACARA
            </span>
            <h1 className="mt-3 text-4xl font-black text-[#241332] tracking-tight">Jelajahi Konser</h1>
            <p className="mt-2 max-w-xl text-[#858092]">Temukan konser dan pengalaman musik yang ingin kamu nikmati.</p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="mt-8 grid gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-lg shadow-slate-200/50 md:grid-cols-[1fr_180px_180px_auto]">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-[#7136A5] focus-within:bg-white">
            <Search size={19} className="text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama konser atau artis..." className="h-12 w-full bg-transparent text-sm outline-none" />
          </div>
          <select value={genre} onChange={(e) => setGenre(e.target.value)} className="h-12 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:border-[#7136A5] focus:bg-white">
            {genres.map((item) => <option key={item || "all"} value={item}>{item || "Semua Genre"}</option>)}
          </select>
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Lokasi konser" className="h-12 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none focus:border-[#7136A5] focus:bg-white" />
          <button type="submit" disabled={loading} className="h-12 rounded-2xl bg-[#241332] px-6 text-sm font-bold text-white shadow-md transition-all hover:bg-[#7136A5] disabled:opacity-60">Cari Konser</button>
        </form>

        {message && <div className="mt-5 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-600 border border-red-100"><AlertCircle size={18} /> {message}</div>}
      </div>

      {/* CONTENT GRID */}
      <div className="mt-8">
        {loading ? (
          <div className="flex min-h-[400px] items-center justify-center"><LoaderCircle className="animate-spin text-[#7136A5]" size={40} /></div>
        ) : concerts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center"><Search className="mx-auto text-slate-300" size={48} /><h2 className="mt-4 font-bold text-slate-800 text-xl">Konser tidak ditemukan</h2><p className="mt-1 text-sm text-slate-500">Coba ubah kata kunci atau filter pencarian.</p></div>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {concerts.map((concert) => (
              <ConcertCard 
                key={concert.id} 
                concert={concert} 
                isFavorite={isFavorite(concert.id)} 
                toggleFavorite={toggleFavorite} 
                favoriteLoading={favoriteLoading}
                onHover={setHoveredId}
                onLeave={() => setHoveredId(null)}
                isHovered={hoveredId === concert.id}
                isAnyHovered={!!hoveredId}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}