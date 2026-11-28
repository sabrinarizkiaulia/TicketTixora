"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, CalendarDays, Clock3, MapPin, Ticket, LoaderCircle,
  Music2, AlertCircle, Heart, Sparkles, Users, ChevronRight,
  ShieldCheck, CheckCircle2, Info, Map, Navigation, ExternalLink,
  Image as ImageIcon
} from "lucide-react";
import { customerApi } from "@/lib/api";
import { API_BASE } from "@/lib/api";

const SERVER_URL = API_BASE.replace(/\/api\/?$/, "");

/* ============================== HELPERS ============================== */

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

function getImageUrl(path) {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${SERVER_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

function getAvailableQuota(category) {
  if (category.available_quota !== undefined && category.available_quota !== null) {
    return Math.max(0, Number(category.available_quota) || 0);
  }
  const quota = Number(category.quota || 0);
  const sold = Number(category.sold_tickets || 0);
  const pending = Number(category.pending_tickets || 0);
  return Math.max(0, quota - sold - pending);
}

function extractCategories(result) {
  const data = result?.data ?? result;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.categories)) return data.categories;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(result?.categories)) return result.categories;
  return [];
}

function getMinAvailablePrice(categories) {
  const available = categories.filter((category) => getAvailableQuota(category) > 0);
  if (available.length === 0) return null;
  return available.reduce((min, category) => Number(category.price) < Number(min.price) ? category : min, available[0]);
}

/* ============================== MAPS HELPERS ============================== */

function hasCoordinates(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  return (
    lat !== null && lat !== undefined && lat !== "" &&
    lng !== null && lng !== undefined && lng !== "" &&
    Number.isFinite(latitude) && Number.isFinite(longitude) &&
    !(latitude === 0 && longitude === 0)
  );
}

function getMapsEmbedUrl(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  const delta = 0.01;
  const bbox = `${longitude - delta},${latitude - delta},${longitude + delta},${latitude + delta}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;
}

function getMapsDirectionUrl(lat, lng, label) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (label && String(label).trim() !== "") {
    const query = encodeURIComponent(`${label} ${latitude},${longitude}`);
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
}

/* ============================== COMPONENT ============================== */

export default function CustomerEventDetail() {
  const params = useParams();
  const id = params?.id;

  const [concert, setConcert] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [favoriteMessage, setFavoriteMessage] = useState("");
  const [toast, setToast] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [purchaseLoading, setPurchaseLoading] = useState(false);

  const categoriesRef = useRef(null);
  const toastTimerRef = useRef(null);

  function showToast(message) {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 3200);
  }

  useEffect(() => {
    return () => { if (toastTimerRef.current) clearTimeout(toastTimerRef.current); };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function loadEvent() {
      try {
        setLoading(true);
        setError("");
        const [concertResult, categoryResult] = await Promise.all([
          customerApi.getConcertDetail(id),
          customerApi.getTicketCategories(id),
        ]);
        if (!mounted) return;
        const concertData = concertResult?.data ?? concertResult;
        const eventData = concertData?.concert ?? concertData;
        if (!eventData || !eventData.id) throw new Error("Data konser tidak ditemukan.");
        setConcert(eventData);
        const categoryList = extractCategories(categoryResult);
        setCategories(categoryList.length > 0 ? categoryList : Array.isArray(eventData.categories) ? eventData.categories : []);
      } catch (err) {
        if (mounted) setError(err.message || "Gagal mengambil detail konser.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    if (id) loadEvent(); else { setLoading(false); setError("ID event tidak ditemukan."); }
    return () => { mounted = false; };
  }, [id]);

  useEffect(() => {
    let mounted = true;
    async function checkFavorite() {
      try {
        const result = await customerApi.getFavorites();
        const favorites = result?.data?.favorites ?? result?.data ?? result?.favorites ?? [];
        if (!mounted || !Array.isArray(favorites)) return;
        const found = favorites.some((item) => Number(item.concert_id ?? item.id) === Number(id));
        setIsFavorite(found);
      } catch { /* ignore */ }
    }
    if (id) checkFavorite();
    return () => { mounted = false; };
  }, [id]);

  async function toggleFavorite() {
    if (favoriteLoading) return;
    try {
      setFavoriteLoading(true);
      setFavoriteMessage("");
      if (isFavorite) {
        await customerApi.removeFavorite(id);
        setIsFavorite(false);
        setFavoriteMessage("Event berhasil dihapus dari favorit.");
      } else {
        await customerApi.addFavorite(id);
        setIsFavorite(true);
        setFavoriteMessage("Event berhasil ditambahkan ke favorit.");
      }
    } catch (err) {
      setFavoriteMessage(err.message || "Gagal memperbarui favorit.");
    } finally {
      setFavoriteLoading(false);
    }
  }

  function handleSelectCategory(category) {
    const available = getAvailableQuota(category);
    if (available <= 0) { showToast("Maaf, tiket untuk kategori ini sudah habis."); return; }
    setSelectedCategory(String(category.id));
  }

  function processPurchase() {
    if (purchaseLoading) return;
    if (!id) { showToast("ID event tidak ditemukan."); return; }
    let targetCategory = null;
    if (selectedCategory !== null) {
      targetCategory = categories.find((category) => String(category.id) === String(selectedCategory));
      if (!targetCategory) { showToast("Kategori tiket tidak ditemukan. Silakan pilih ulang."); return; }
    } else {
      targetCategory = getMinAvailablePrice(categories);
    }
    if (!targetCategory) { showToast("Belum ada kategori tiket yang tersedia."); return; }
    if (getAvailableQuota(targetCategory) <= 0) { showToast("Maaf, tiket kategori ini sudah habis."); return; }
    const bookingUrl = `/customer/events/${encodeURIComponent(id)}/booking?category=${encodeURIComponent(targetCategory.id)}`;
    setPurchaseLoading(true);
    window.location.assign(bookingUrl);
  }

  function scrollToCategories() {
    categoriesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F6FA]">
        <div className="text-center">
          <LoaderCircle className="mx-auto mb-3 animate-spin text-[#7136A5]" size={40} />
          <p className="text-sm font-semibold text-slate-500">Memuat detail event...</p>
        </div>
      </div>
    );
  }

  if (error || !concert) {
    return (
      <div className="mx-auto max-w-3xl px-5 pb-10 pt-24 lg:pt-10 bg-[#F7F6FA] min-h-screen">
        <div className="rounded-3xl border border-red-100 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500"><AlertCircle size={26} /></div>
          <h2 className="text-lg font-bold text-slate-900">Event tidak dapat ditampilkan</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">{error || "Data konser tidak ditemukan."}</p>
          <Link href="/customer/events" className="mt-6 inline-flex rounded-xl bg-[#241332] px-6 py-3 text-sm font-semibold text-white shadow-lg">Kembali ke Daftar Event</Link>
        </div>
      </div>
    );
  }

  const image = getImageUrl(concert.image_url);
  const venuePhoto = getImageUrl(
    concert.venue_image ||
    concert.venue_photo ||
    concert.venue_url ||
    concert.venue_photo_url ||
    null
  );
  const hasMap = hasCoordinates(concert.latitude, concert.longitude);
  const hasVenuePhoto = !!venuePhoto;

  const availableCategories = categories.filter((category) => getAvailableQuota(category) > 0).length;
  const minAvailable = getMinAvailablePrice(categories);
  const minPrice = minAvailable ? Number(minAvailable.price) : null;
  const selectedData = selectedCategory ? categories.find(c => String(c.id) === String(selectedCategory)) : null;

  return (
    <div className="min-h-screen bg-[#F7F6FA] font-sans">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 lg:px-8 lg:pb-16 lg:pt-10">

        {/* BREADCRUMB */}
        <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
          <Link href="/customer/events" className="flex items-center gap-1.5 transition hover:text-[#7136A5] font-semibold">
            <ArrowLeft size={16} /> Event
          </Link>
          <ChevronRight size={14} className="text-slate-300" />
          <span className="truncate font-bold text-[#241332]">{concert.title}</span>
        </div>

        {/* HERO EVENT (Editorial Overlay) */}
        <div className="relative overflow-hidden rounded-[2.5rem] bg-[#241332] shadow-2xl flex flex-col lg:block lg:h-[500px]">
          {/* Gambar Background */}
          {image ? (
            <img src={image} alt={concert.title} className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0 bg-[#241332]" />
          )}

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F0518] via-[#0F0518]/60 to-transparent lg:bg-gradient-to-r lg:from-[#0F0518] lg:via-[#0F0518]/70 lg:to-transparent" />

          {/* Konten di atas gambar */}
          <div className="relative z-10 flex h-full flex-col justify-end p-8 sm:p-12 lg:w-3/5 lg:justify-center">
            <div className="mb-4 flex items-center gap-3">
              {concert.genre && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
                  <Sparkles size={14} /> {concert.genre}
                </span>
              )}
              <button
                onClick={toggleFavorite}
                disabled={favoriteLoading}
                className={`flex items-center gap-2 text-xs font-bold px-4 py-1.5 rounded-full transition-colors backdrop-blur-md border ${
                  isFavorite ? "bg-rose-500/90 text-white border-rose-400" : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                }`}
              >
                {favoriteLoading ? <LoaderCircle size={14} className="animate-spin" /> : <Heart size={14} fill={isFavorite ? "currentColor" : "none"} />}
                {isFavorite ? "Tersimpan" : "Simpan"}
              </button>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-tight mb-4 drop-shadow-lg">
              {concert.title}
            </h1>
            <p className="text-xl text-slate-200 font-medium flex items-center gap-2 mb-8">
              <Music2 size={24} className="text-[#A875D4]" /> {concert.artist || "-"}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-white">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Tanggal</span>
                <span className="font-bold flex items-center gap-2"><CalendarDays size={16} /> {formatDate(concert.event_date)}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Waktu</span>
                <span className="font-bold flex items-center gap-2"><Clock3 size={16} /> {concert.event_time ? String(concert.event_time).slice(0, 5) : "-"} WIB</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Lokasi</span>
                <span className="font-bold flex items-center gap-2"><MapPin size={16} /> {concert.venue || "-"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* KONTEN UTAMA (Split Grid) */}
        <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_380px]">

          <div className="space-y-12">

            {/* TENTANG EVENT */}
            <section>
              <div className="flex items-center gap-3 mb-6">
                <div className="h-6 w-1.5 rounded-full bg-[#7136A5]"></div>
                <h2 className="text-2xl font-black text-[#241332]">Tentang Event</h2>
              </div>
              <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed text-sm sm:text-base">
                <p className="whitespace-pre-line">{concert.description || "Belum ada deskripsi untuk event ini."}</p>
              </div>
            </section>

            {/* LOKASI & VENUE (FOTO + PETA) — TAMBAHAN */}
            {(hasVenuePhoto || hasMap) && (
              <section>
                <div className="flex items-center justify-between gap-3 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="h-6 w-1.5 rounded-full bg-[#7136A5]"></div>
                    <h2 className="text-2xl font-black text-[#241332]">Lokasi & Venue</h2>
                  </div>
                  {hasMap && (
                    <a
                      href={getMapsDirectionUrl(concert.latitude, concert.longitude, concert.venue || concert.location)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:border-[#7136A5] hover:bg-[#F7F6FA] hover:text-[#7136A5]"
                    >
                      <Navigation size={15} />
                      Petunjuk Arah
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {/* FOTO VENUE */}
                  {hasVenuePhoto ? (
                    <a
                      href={venuePhoto}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-sm"
                    >
                      <div className="relative h-[260px] sm:h-[300px]">
                        <img
                          src={venuePhoto}
                          alt={concert.venue || "Foto venue"}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                        <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md">
                          <ImageIcon size={13} />
                          Foto Venue
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                          <p className="text-base font-bold text-white drop-shadow">{concert.venue || "Venue"}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-white/80">
                            <MapPin size={12} />
                            {concert.location || "-"}
                          </p>
                        </div>
                      </div>
                    </a>
                  ) : (
                    <div className="flex h-[260px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white sm:h-[300px]">
                      <ImageIcon size={36} className="text-slate-300" />
                      <p className="mt-2 text-sm font-semibold text-slate-500">Foto venue belum tersedia</p>
                    </div>
                  )}

                  {/* PETA */}
                  {hasMap ? (
                    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                      <div className="relative h-[260px] sm:h-[300px]">
                        <iframe
                          title="Peta Lokasi Event"
                          src={getMapsEmbedUrl(concert.latitude, concert.longitude)}
                          className="h-full w-full border-0"
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                        />
                        <div className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#7136A5] shadow-md backdrop-blur">
                          <Map size={13} />
                          Peta Lokasi
                        </div>
                        <div className="pointer-events-none absolute bottom-4 left-4 right-4 rounded-xl bg-white/95 px-3 py-2 shadow-md backdrop-blur">
                          <p className="truncate text-xs font-bold text-[#241332]">
                            {concert.venue || "Venue"}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {Number(concert.latitude).toFixed(6)}, {Number(concert.longitude).toFixed(6)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex h-[260px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white sm:h-[300px]">
                      <Map size={36} className="text-slate-300" />
                      <p className="mt-2 text-sm font-semibold text-slate-500">Koordinat lokasi belum tersedia</p>
                    </div>
                  )}
                </div>

                {/* DETAIL ALAMAT */}
                <div className="mt-4 flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#7136A5]/10 text-[#7136A5]">
                    <MapPin size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#241332]">{concert.venue || "Venue belum ditentukan"}</p>
                    <p className="mt-0.5 text-sm text-slate-500">{concert.location || "Lokasi belum ditentukan"}</p>
                  </div>
                </div>
              </section>
            )}

            {/* PILIH KATEGORI TIKET (Desain Premium Card) */}
            <section ref={categoriesRef} className="scroll-mt-24">
              <div className="flex items-end justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="h-6 w-1.5 rounded-full bg-[#7136A5]"></div>
                  <h2 className="text-2xl font-black text-[#241332]">Pilih Tiket</h2>
                </div>
                <p className="text-sm font-semibold text-[#858092]">{availableCategories} Kategori Tersedia</p>
              </div>

              {categories.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                  <Ticket size={40} className="mx-auto mb-3 text-slate-300" />
                  <p className="text-base font-bold text-slate-700">Kategori tiket belum tersedia</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {categories.map((category) => {
                    const available = getAvailableQuota(category);
                    const soldOut = available <= 0;
                    const isSelected = String(selectedCategory) === String(category.id);

                    return (
                      <button
                        key={category.id}
                        type="button"
                        disabled={soldOut}
                        onClick={() => handleSelectCategory(category)}
                        className={`group relative flex w-full flex-col sm:flex-row items-start sm:items-center justify-between overflow-hidden rounded-2xl border p-5 sm:p-6 transition-all duration-300 focus:outline-none ${
                          soldOut 
                            ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60" 
                            : isSelected 
                              ? "border-[#7136A5] bg-[#F7F6FA] shadow-md ring-1 ring-[#7136A5]" 
                              : "border-slate-200 bg-white hover:border-[#7136A5]/50 hover:shadow-lg"
                        }`}
                      >
                        {/* Kiri: Info Tiket */}
                        <div className="flex items-center gap-5 mb-4 sm:mb-0">
                          <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                            isSelected ? "border-[#7136A5] bg-[#7136A5]" : "border-slate-300"
                          }`}>
                            {isSelected && <CheckCircle2 size={14} className="text-white" />}
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-[#241332]">{category.name}</h3>
                            <p className={`text-sm mt-0.5 font-medium ${soldOut ? "text-rose-500" : "text-slate-500"}`}>
                              {soldOut ? "Tiket Habis" : `Sisa ${available} tiket`}
                            </p>
                          </div>
                        </div>

                        {/* Kanan: Harga & Tombol */}
                        <div className="flex items-center justify-between sm:justify-end gap-6 sm:gap-8 ml-11 sm:ml-0">
                          <div className="text-left sm:text-right">
                            <p className="text-xl font-black text-[#241332]">{formatRupiah(category.price)}</p>
                            <p className="text-xs text-slate-400 font-medium">/ tiket</p>
                          </div>
                          <div className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${
                            soldOut ? "bg-slate-100 text-slate-400" : isSelected ? "bg-[#7136A5] text-white shadow-md" : "bg-white border border-slate-200 text-[#7136A5] group-hover:border-[#7136A5]"
                          }`}>
                            {soldOut ? "Habis" : isSelected ? "Dipilih" : "Pilih"}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* SYARAT & KETENTUAN */}
            <section>
              <div className="flex items-center gap-3 mb-6">
                <div className="h-6 w-1.5 rounded-full bg-[#7136A5]"></div>
                <h2 className="text-2xl font-black text-[#241332]">Syarat & Ketentuan</h2>
              </div>
              <div className="bg-white rounded-2xl p-6 border border-slate-200">
                <ul className="space-y-4 text-sm text-slate-600">
                  <li className="flex items-start gap-3"><CheckCircle2 size={18} className="text-[#7136A5] shrink-0 mt-0.5" /> Tiket yang sudah dibeli tidak dapat dikembalikan atau ditukar.</li>
                  <li className="flex items-start gap-3"><CheckCircle2 size={18} className="text-[#7136A5] shrink-0 mt-0.5" /> Anak di bawah usia 12 tahun harus didampingi orang tua.</li>
                  <li className="flex items-start gap-3"><CheckCircle2 size={18} className="text-[#7136A5] shrink-0 mt-0.5" /> Dilarang membawa makanan, minuman, dan senjata tajam ke dalam venue.</li>
                </ul>
              </div>
            </section>
          </div>

          {/* KANAN: SIDEBAR STICKY (Ringkasan Pesanan) */}
          <aside className="h-fit lg:sticky lg:top-10">
            <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-200/60 border border-slate-100">
              <div className="border-b border-slate-100 bg-[#241332] px-6 py-5">
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                  <ShieldCheck size={20} className="text-[#A875D4]" /> Ringkasan Pesanan
                </h2>
              </div>

              <div className="p-6">
                <dl className="space-y-4 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-slate-500">Kategori</dt>
                    <dd className="font-bold text-[#241332] text-right">
                      {selectedData ? selectedData.name : "Belum dipilih"}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-slate-500">Harga</dt>
                    <dd className="font-bold text-[#241332]">
                      {selectedData ? formatRupiah(selectedData.price) : "-"}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-slate-500">Sisa Kuota</dt>
                    <dd className="font-bold text-emerald-600">
                      {selectedData ? getAvailableQuota(selectedData) : "-"}
                    </dd>
                  </div>
                </dl>

                <div className="my-5 border-t border-slate-100" />

                <div className="flex items-end justify-between mb-6">
                  <span className="text-sm font-bold text-slate-500">Total Pembayaran</span>
                  <span className="text-2xl font-black text-[#7136A5]">
                    {selectedData ? formatRupiah(selectedData.price) : "Rp 0"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={processPurchase}
                  disabled={purchaseLoading || availableCategories === 0}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7136A5] px-4 py-4 text-sm font-bold text-white shadow-lg shadow-[#7136A5]/30 transition-all hover:bg-[#5A2D80] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {purchaseLoading ? (
                    <><LoaderCircle size={18} className="animate-spin" /> Memproses...</>
                  ) : (
                    <><Ticket size={18} /> Lanjut ke Pembayaran</>
                  )}
                </button>

                <p className="mt-4 text-center text-xs text-slate-400">
                  Dengan melanjutkan, kamu menyetujui S&K yang berlaku.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-10 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#241332] px-6 py-3 text-sm font-bold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}