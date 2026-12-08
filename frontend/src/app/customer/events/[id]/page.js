"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, CalendarDays, Clock3, MapPin, Ticket, LoaderCircle, Music2, AlertCircle, Heart, Sparkles, ChevronRight, ShieldCheck, CheckCircle2, Image as ImageIcon, Info, Building2, Tag, Minus, Plus,
} from "lucide-react";

import { customerApi, API_BASE } from "@/lib/api";

const SERVER_URL = API_BASE.replace(/\/api\/?$/, "");

/* =====================================================
   HELPERS
===================================================== */

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function formatShortDate(value) {
  if (!value) return { day: "-", month: "-", year: "-" };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { day: "-", month: "-", year: "-" };
  return {
    day: date.toLocaleDateString("id-ID", { day: "2-digit" }),
    month: date.toLocaleDateString("id-ID", { month: "short" }).toUpperCase(),
    year: date.toLocaleDateString("id-ID", { year: "numeric" }),
  };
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

/* =====================================================
   COMPONENT
===================================================== */

export default function CustomerEventDetail() {
  const params = useParams();
  const router = useRouter();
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
  const [quantity, setQuantity] = useState(1);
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

  /* =====================================================
     LOAD DETAIL EVENT
  ===================================================== */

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

    if (id) loadEvent();
    else { setLoading(false); setError("ID event tidak ditemukan."); }

    return () => { mounted = false; };
  }, [id]);

  /* =====================================================
     CHECK FAVORITE
  ===================================================== */

  useEffect(() => {
    let mounted = true;
    async function checkFavorite() {
      try {
        const result = await customerApi.getFavorites();
        const favorites = result?.data?.favorites ?? result?.data ?? result?.favorites ?? [];
        if (!mounted || !Array.isArray(favorites)) return;
        const found = favorites.some((item) => Number(item.concert_id ?? item.id) === Number(id));
        setIsFavorite(found);
      } catch {}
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

  /* =====================================================
     TICKET ACTION & CHECKOUT
  ===================================================== */

  function handleSelectCategory(category) {
    const available = getAvailableQuota(category);
    if (available <= 0) {
      showToast("Maaf, tiket untuk kategori ini sudah habis.");
      return;
    }
    if (String(selectedCategory) !== String(category.id)) setQuantity(1);
    setSelectedCategory(String(category.id));
  }

  function handleQuantityChange(action) {
    if (!selectedData) return;
    const maxAvailable = getAvailableQuota(selectedData);
    if (action === "inc" && quantity < maxAvailable) setQuantity((prev) => prev + 1);
    else if (action === "dec" && quantity > 1) setQuantity((prev) => prev - 1);
  }

  async function processPurchase() {
    if (purchaseLoading) return;

    let targetCategory = null;
    if (selectedCategory !== null) {
      targetCategory = categories.find((category) => String(category.id) === String(selectedCategory));
      if (!targetCategory) { showToast("Kategori tiket tidak ditemukan. Silakan pilih ulang."); return; }
    } else {
      targetCategory = getMinAvailablePrice(categories);
    }

    if (!targetCategory) { showToast("Belum ada kategori tiket yang tersedia."); return; }
    if (getAvailableQuota(targetCategory) <= 0) { showToast("Maaf, tiket kategori ini sudah habis."); return; }

    try {
      setPurchaseLoading(true);
      
      // Panggil API untuk membuat pesanan
      const response = await customerApi.createOrder({
        concert_id: Number(id),
        ticket_category_id: Number(targetCategory.id),
        quantity: Number(quantity),
      });

      const data = response?.data ?? response;
      const orderId = data?.id ?? data?.order_id ?? data?.order?.id;

      if (!orderId) {
        throw new Error(response?.message || "Pesanan berhasil, tetapi ID pesanan tidak ditemukan.");
      }

      showToast("Pesanan berhasil dibuat! Mengarahkan ke pembayaran...");
      
      // Redirect ke halaman pembayaran
      setTimeout(() => {
        router.push(`/customer/checkout/payment?order_id=${orderId}`);
      }, 1000);

    } catch (err) {
      showToast(err.message || "Gagal membuat pesanan.");
    } finally {
      setPurchaseLoading(false);
    }
  }

  function scrollToCategories() {
    categoriesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* =====================================================
     LOADING & ERROR
  ===================================================== */

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F3F8]">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#7136A5]/10">
            <LoaderCircle className="animate-spin text-[#7136A5]" size={30} />
          </div>
          <p className="text-sm font-semibold text-slate-500">Memuat detail event...</p>
        </div>
      </div>
    );
  }

  if (error || !concert) {
    return (
      <div className="mx-auto min-h-screen max-w-3xl bg-[#F5F3F8] px-5 pb-10 pt-24 lg:pt-10">
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertCircle size={26} />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Event tidak dapat ditampilkan</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">{error || "Data konser tidak ditemukan."}</p>
          <Link href="/customer/events" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#7136A5] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#5A2D80]">
            <ArrowLeft size={16} /> Kembali ke Daftar Event
          </Link>
        </div>
      </div>
    );
  }

  const image = getImageUrl(concert.image_url);
  const venuePhoto = getImageUrl(concert.venue_image || concert.venue_photo || concert.venue_url || concert.venue_photo_url || null);
  const venueName = concert.venue || "Venue belum ditentukan";
  const venueAddress = concert.location || concert.address || concert.venue_address || "";
  const hasVenueInformation = Boolean(venueName && venueName !== "Venue belum ditentukan") || Boolean(venueAddress) || Boolean(venuePhoto);
  const availableCategories = categories.filter((category) => getAvailableQuota(category) > 0).length;
  const minAvailable = getMinAvailablePrice(categories);
  const minPrice = minAvailable ? Number(minAvailable.price) : null;
  const selectedData = selectedCategory ? categories.find((category) => String(category.id) === String(selectedCategory)) : null;
  const shortDate = formatShortDate(concert.event_date);
  const totalPrice = selectedData ? Number(selectedData.price) * quantity : 0;

  /* =====================================================
     MAIN VIEW
  ===================================================== */

  return (
    <div className="min-h-screen bg-[#F5F3F8] font-sans">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 lg:px-8 lg:pb-16 lg:pt-10">
        
        {/* BREADCRUMB */}
        <nav className="mb-6 flex items-center gap-2 text-sm">
          <Link href="/customer/events" className="inline-flex items-center gap-2 font-semibold text-slate-500 transition hover:text-[#7136A5]">
            <ArrowLeft size={16} /> Daftar Event
          </Link>
          <ChevronRight size={14} className="text-slate-300" />
          <span className="max-w-[220px] truncate font-semibold text-[#241332]">{concert.title}</span>
        </nav>

        {/* EDITORIAL HERO */}
        <section className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-stretch">
          <div className="relative min-h-[340px] overflow-hidden rounded-[32px] bg-[#241332] shadow-[0_30px_60px_-30px_rgba(36,19,50,0.5)] sm:min-h-[440px] lg:min-h-[540px]">
            {image ? (
              <img src={image} alt={concert.title} className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#241332] via-[#39204B] to-[#7136A5]" />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#12081B]/90 via-[#12081B]/30 to-transparent" />

            <div className="absolute left-6 right-6 top-6 flex flex-wrap items-center justify-between gap-3">
              {concert.genre && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur-md">
                  <Sparkles size={12} /> {concert.genre}
                </span>
              )}
              <button
                type="button"
                onClick={toggleFavorite}
                disabled={favoriteLoading}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-[0.14em] backdrop-blur-md transition ${
                  isFavorite ? "bg-rose-500 text-white shadow-lg shadow-rose-500/30" : "bg-white/15 text-white hover:bg-white/25"
                }`}
              >
                {favoriteLoading ? <LoaderCircle size={12} className="animate-spin" /> : <Heart size={12} fill={isFavorite ? "currentColor" : "none"} />}
                {isFavorite ? "Tersimpan" : "Favorit"}
              </button>
            </div>

            <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-4 p-6 sm:p-8">
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-center justify-center rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-md border border-white/20">
                  <span className="text-2xl font-black leading-none text-white sm:text-3xl">{shortDate.day}</span>
                  <span className="mt-1 text-[10px] font-bold tracking-[0.2em] text-[#D4B4F3]">{shortDate.month}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">{shortDate.year}</p>
                  <p className="mt-1 text-sm font-semibold text-white">{concert.event_time ? String(concert.event_time).slice(0, 5) : "-"} WIB</p>
                </div>
              </div>
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 border border-white/20 text-white backdrop-blur-md">
                <Music2 size={22} />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[32px] border border-[#EAE5F0] bg-white p-8 shadow-[0_10px_40px_rgba(36,19,50,0.04)] sm:p-10">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#9A8DA8]">TicketTixora Presents</p>
              <h1 className="mt-3 text-3xl font-black leading-[1.15] tracking-tight text-[#241332] sm:text-4xl lg:text-[44px]">{concert.title}</h1>
              <p className="mt-4 flex items-center gap-2 text-base font-medium text-slate-500 sm:text-lg">
                <Music2 size={20} className="shrink-0 text-[#7136A5]" /> {concert.artist || "Artis belum dicantumkan"}
              </p>

              <div className="my-7 h-px bg-gradient-to-r from-[#EAE5F0] via-[#EAE5F0] to-transparent" />

              <ul className="space-y-5">
                <li className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7136A5]/10 text-[#7136A5]"><CalendarDays size={18} /></span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A8DA8]">Tanggal</p>
                    <p className="mt-1 text-sm font-semibold text-[#241332]">{formatDate(concert.event_date)}</p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7136A5]/10 text-[#7136A5]"><Clock3 size={18} /></span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A8DA8]">Waktu</p>
                    <p className="mt-1 text-sm font-semibold text-[#241332]">{concert.event_time ? String(concert.event_time).slice(0, 5) : "-"} WIB</p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7136A5]/10 text-[#7136A5]"><MapPin size={18} /></span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A8DA8]">Lokasi</p>
                    <p className="mt-1 line-clamp-2 text-sm font-semibold text-[#241332]">{concert.venue || "-"}</p>
                  </div>
                </li>
              </ul>
            </div>

            {minPrice !== null && (
              <div className="mt-8 flex items-center justify-between gap-4 rounded-2xl bg-[#F8F5FA] px-6 py-5 border border-[#EAE5F0]">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A8DA8]">Harga Mulai Dari</p>
                  <p className="mt-1 text-2xl font-black text-[#7136A5]">{formatRupiah(minPrice)}</p>
                </div>
                <Tag size={24} className="text-[#B99BD2]" />
              </div>
            )}
          </div>
        </section>

        {/* MAIN CONTENT */}
        <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
          
          <div className="min-w-0 space-y-12">
            
            {/* ABOUT */}
            <section>
              <div className="mb-5 flex items-center gap-3">
                <span className="text-[10px] font-black tracking-[0.2em] text-[#7136A5]">01</span>
                <span className="h-px flex-1 bg-[#EAE5F0]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9A8DA8]">Tentang Event</span>
              </div>
              <h2 className="mb-5 text-2xl font-black text-[#241332] sm:text-3xl">Mengenal Event Ini</h2>
              <div className="rounded-3xl border border-[#EAE5F0] bg-white p-6 shadow-[0_5px_25px_rgba(36,19,50,0.02)] sm:p-8">
                <p className="whitespace-pre-line text-sm leading-8 text-slate-600 sm:text-[15px]">{concert.description || "Belum ada deskripsi untuk event ini."}</p>
              </div>
            </section>

            {/* VENUE */}
            {hasVenueInformation && (
              <section>
                <div className="mb-5 flex items-center gap-3">
                  <span className="text-[10px] font-black tracking-[0.2em] text-[#7136A5]">02</span>
                  <span className="h-px flex-1 bg-[#EAE5F0]" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9A8DA8]">Lokasi</span>
                </div>
                <h2 className="mb-5 text-2xl font-black text-[#241332] sm:text-3xl">Lokasi & Venue</h2>

                <div className="space-y-4">
                  {venuePhoto && (
                    <div className="group relative overflow-hidden rounded-3xl border border-[#EAE5F0] bg-white p-2 shadow-[0_5px_25px_rgba(36,19,50,0.05)]">
                      <div className="relative aspect-[16/8] overflow-hidden rounded-[22px] bg-[#F0ECF4] sm:aspect-[16/7]">
                        <img src={venuePhoto} alt={`Foto ${venueName}`} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.025]" />
                        <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-[#241332]/75 px-4 py-2 text-[11px] font-bold text-white backdrop-blur-md">
                          <ImageIcon size={14} /> FOTO VENUE
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="overflow-hidden rounded-3xl border border-[#EAE5F0] bg-white shadow-[0_5px_25px_rgba(36,19,50,0.02)]">
                    <div className="flex items-center gap-3 border-b border-[#F0ECF4] bg-gradient-to-r from-[#F8F4FC] to-white px-6 py-5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#7136A5]/10 text-[#7136A5]"><Building2 size={21} /></div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A8DA8]">Informasi Tempat</p>
                        <h3 className="mt-0.5 text-base font-black text-[#241332]">Detail Venue</h3>
                      </div>
                    </div>

                    <div className="divide-y divide-[#F0ECF4] px-6">
                      <div className="flex items-start gap-4 py-5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7136A5]/10 text-[#7136A5]"><Building2 size={18} /></div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A8DA8]">Nama Venue</p>
                          <p className="mt-1.5 text-sm font-bold leading-6 text-[#241332] sm:text-base">{venueName}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4 py-5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7136A5]/10 text-[#7136A5]"><MapPin size={18} /></div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A8DA8]">Alamat Lengkap</p>
                          <p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-slate-600 sm:text-[15px]">{venueAddress || "Alamat venue belum dicantumkan."}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* TICKET CATEGORY */}
            <section ref={categoriesRef} className="scroll-mt-24">
              <div className="mb-5 flex items-center gap-3">
                <span className="text-[10px] font-black tracking-[0.2em] text-[#7136A5]">03</span>
                <span className="h-px flex-1 bg-[#EAE5F0]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9A8DA8]">Tiket</span>
              </div>

              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <h2 className="text-2xl font-black text-[#241332] sm:text-3xl">Pilih Kategori Tiket</h2>
                <span className="rounded-full border border-[#E7DDF0] bg-white px-3.5 py-1.5 text-xs font-bold text-[#7136A5]">{availableCategories} Tersedia</span>
              </div>

              {categories.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#D9CDE5] bg-white px-6 py-12 text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#7136A5]/10 text-[#7136A5]"><Ticket size={25} /></div>
                  <p className="text-base font-bold text-[#241332]">Kategori tiket belum tersedia</p>
                  <p className="mt-2 text-sm text-slate-500">Silakan cek kembali beberapa saat lagi.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {categories.map((category) => {
                    const available = getAvailableQuota(category);
                    const soldOut = available <= 0;
                    const isSelected = String(selectedCategory) === String(category.id);

                    return (
                      <div
                        key={category.id}
                        onClick={() => !soldOut && handleSelectCategory(category)}
                        className={`group relative flex w-full flex-col overflow-hidden rounded-2xl border transition-all duration-200 sm:flex-row sm:items-stretch ${
                          soldOut ? "cursor-not-allowed border-slate-200 opacity-60 bg-white" : isSelected ? "border-[#7136A5] bg-white shadow-[0_10px_30px_rgba(113,54,165,0.12)] ring-1 ring-[#7136A5] cursor-pointer" : "border-[#EAE5F0] bg-white hover:border-[#B99BD2] hover:shadow-[0_10px_30px_rgba(36,19,50,0.06)] cursor-pointer"
                        }`}
                      >
                        <div className={`flex items-center justify-between gap-3 px-5 py-4 sm:w-[38%] sm:flex-col sm:items-start sm:justify-center sm:border-r sm:border-dashed sm:px-6 sm:py-6 ${isSelected ? "bg-[#F8F3FC]" : "bg-[#FAF9FC]"}`}>
                          <div className="flex items-center gap-3">
                            <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${isSelected ? "border-[#7136A5] bg-[#7136A5]" : "border-slate-300 bg-white"}`}>
                              {isSelected && <CheckCircle2 size={14} className="text-white" />}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#9A8DA8]">Kategori</p>
                              <h3 className="mt-0.5 truncate text-sm font-black text-[#241332] sm:text-base">{category.name}</h3>
                            </div>
                          </div>

                          <p className={`text-[10px] font-bold uppercase tracking-[0.14em] sm:mt-3 ${soldOut ? "text-rose-500" : available <= 10 ? "text-amber-600" : "text-emerald-600"}`}>
                            {soldOut ? "Sold Out" : `${available} Tersisa`}
                          </p>
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center sm:px-6 sm:py-6">
                          <div className="text-left">
                            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#9A8DA8]">Harga</p>
                            <p className="mt-0.5 text-lg font-black text-[#7136A5] sm:text-xl">{formatRupiah(category.price)}</p>
                          </div>

                          {isSelected ? (
                            <div className="flex items-center gap-3 self-start sm:self-center" onClick={(e) => e.stopPropagation()}>
                              <button type="button" onClick={() => handleQuantityChange("dec")} disabled={quantity <= 1} className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#EAE5F0] bg-white text-[#241332] transition hover:bg-slate-50 disabled:opacity-50">
                                <Minus size={16} />
                              </button>
                              <span className="min-w-[24px] text-center text-base font-bold text-[#241332]">{quantity}</span>
                              <button type="button" onClick={() => handleQuantityChange("inc")} disabled={quantity >= available} className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#EAE5F0] bg-white text-[#241332] transition hover:bg-slate-50 disabled:opacity-50">
                                <Plus size={16} />
                              </button>
                            </div>
                          ) : (
                            <span className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${soldOut ? "bg-slate-100 text-slate-400" : "bg-[#F3EDF8] text-[#7136A5] group-hover:bg-[#7136A5] group-hover:text-white"}`}>
                              {soldOut ? "Habis" : "Pilih"}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* TERMS */}
            <section>
              <div className="mb-5 flex items-center gap-3">
                <span className="text-[10px] font-black tracking-[0.2em] text-[#7136A5]">04</span>
                <span className="h-px flex-1 bg-[#EAE5F0]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9A8DA8]">Ketentuan</span>
              </div>
              <h2 className="mb-5 text-2xl font-black text-[#241332] sm:text-3xl">Syarat & Ketentuan</h2>
              <div className="rounded-3xl border border-[#EAE5F0] bg-white p-6 shadow-[0_5px_25px_rgba(36,19,50,0.02)] sm:p-7">
                <ul className="space-y-4 text-sm leading-6 text-slate-600">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#7136A5]" />
                    <span>Tiket yang sudah dibeli tidak dapat dikembalikan atau ditukar.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#7136A5]" />
                    <span>Anak di bawah usia 12 tahun harus didampingi orang tua.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#7136A5]" />
                    <span>Dilarang membawa makanan, minuman, dan senjata tajam ke dalam venue.</span>
                  </li>
                </ul>
              </div>
            </section>
          </div>

          {/* ORDER SUMMARY — RECEIPT STYLE */}
          <aside className="h-fit space-y-4 lg:sticky lg:top-8">
            <div className="overflow-hidden rounded-3xl border border-[#EAE5F0] bg-white shadow-[0_20px_50px_-20px_rgba(36,19,50,0.15)]">
              <div className="border-b border-dashed border-[#E5DDEB] px-6 pb-5 pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7136A5] text-white"><ShieldCheck size={18} /></div>
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#9A8DA8]">Order Receipt</p>
                      <h2 className="text-sm font-black text-[#241332]">Ringkasan Pesanan</h2>
                    </div>
                  </div>
                  <span className="rounded-md bg-[#F3EDF8] px-2 py-1 text-[9px] font-black uppercase tracking-wider text-[#7136A5]">#{String(concert.id).slice(-6)}</span>
                </div>
              </div>

              <div className="px-6 pb-6 pt-5">
                <div className="mb-5 rounded-2xl bg-[#F8F5FA] p-4">
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#9A8DA8]">Event</p>
                  <p className="mt-1 line-clamp-2 text-sm font-bold leading-6 text-[#241332]">{concert.title}</p>
                  <p className="mt-1 text-[11px] font-medium text-slate-500">{formatDate(concert.event_date)}</p>
                </div>

                <dl className="space-y-3.5 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-slate-500">Kategori</dt>
                    <dd className="max-w-[60%] text-right font-bold text-[#241332]">{selectedData ? selectedData.name : "Belum dipilih"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Harga Satuan</dt>
                    <dd className="font-bold text-[#241332]">{selectedData ? formatRupiah(selectedData.price) : "-"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Jumlah Tiket</dt>
                    <dd className="font-bold text-[#241332]">{selectedData ? `${quantity} Tiket` : "-"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Sisa Kuota</dt>
                    <dd className="font-bold text-emerald-600">{selectedData ? getAvailableQuota(selectedData) : "-"}</dd>
                  </div>
                </dl>

                <div className="my-5 border-t border-dashed border-[#E5DDEB]" />

                <div className="mb-6">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A8DA8]">Total Pembayaran</p>
                  <p className="mt-1 text-3xl font-black tracking-tight text-[#7136A5]">{selectedData ? formatRupiah(totalPrice) : "Rp 0"}</p>
                  <p className="mt-1 text-[11px] text-slate-400">Belum termasuk biaya tambahan jika berlaku.</p>
                </div>

                <button
                  type="button"
                  onClick={processPurchase}
                  disabled={purchaseLoading || availableCategories === 0 || !selectedData}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7136A5] px-4 py-4 text-sm font-bold text-white shadow-[0_10px_25px_rgba(113,54,165,0.28)] transition hover:-translate-y-0.5 hover:bg-[#5A2D80] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  {purchaseLoading ? (
                    <><LoaderCircle size={18} className="animate-spin" /> Memproses...</>
                  ) : (
                    <><Ticket size={18} /> Lanjut ke Pembayaran <ChevronRight size={17} /></>
                  )}
                </button>

                <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[#F8F5FA] p-3.5">
                  <Info size={15} className="mt-0.5 shrink-0 text-[#7136A5]" />
                  <p className="text-[11px] leading-5 text-slate-500">Dengan melanjutkan, kamu menyetujui syarat dan ketentuan pembelian tiket yang berlaku.</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-8 left-1/2 z-50 flex max-w-[90%] -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/10 bg-[#241332] px-5 py-4 text-sm font-semibold text-white shadow-2xl">
          <Info size={17} className="shrink-0 text-[#D4B4F3]" />
          {toast}
        </div>
      )}

      {/* FAVORITE MESSAGE */}
      {favoriteMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl border border-[#EAE5F0] bg-white p-4 shadow-2xl">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={17} /></div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-6 text-[#241332]">{favoriteMessage}</p>
              <button type="button" onClick={() => setFavoriteMessage("")} className="mt-2 text-xs font-bold text-[#7136A5] hover:underline">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}