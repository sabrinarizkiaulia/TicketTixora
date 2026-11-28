"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import {
  ArrowLeft, Save, Image as ImageIcon, Music2, Info, RefreshCw,
  Plus, Trash2, Ticket, CheckCircle2, MapPin, Search, ExternalLink,
} from "lucide-react";

const genres = ["Pop", "Rock", "Indie", "Jazz", "EDM", "Dangdut", "K-Pop", "R&B", "Metal", "Festival", "Lainnya"];

const initialForm = {
  title: "", artist: "", genre: "", location: "", venue: "",
  description: "", event_date: "", event_time: "", ticket_url: "", source_url: "",
};

const createCategory = () => ({ name: "", price: "", quota: "", description: "", benefits: "" });

const cardClass = "rounded-2xl border border-[#EADFC8] bg-white p-5 shadow-[0_1px_2px_rgba(23,17,31,0.04),0_8px_24px_-12px_rgba(23,17,31,0.08)] sm:p-7";
const chipClass = "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1E1727] to-[#120D19] text-[#D9B872] shadow-sm ring-1 ring-[#D9B872]/20";
const titleClass = "text-[15px] font-bold text-[#17111F]";
const subtitleClass = "mt-0.5 text-xs text-[#8A7F72]";
const goldButton = "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#DDBC78] to-[#C29B4F] px-5 py-3 text-sm font-semibold text-[#17111F] shadow-sm transition hover:from-[#E6C888] hover:to-[#CBA559] disabled:cursor-not-allowed disabled:opacity-60";

export default function CreateEventPage() {
  const router = useRouter();
  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState([{ ...createCategory(), name: "Reguler" }]);
  const [poster, setPoster] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState([]);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [venueImage, setVenueImage] = useState(null);
  const [isLoadingImage, setIsLoadingImage] = useState(false);

  useEffect(() => {
    if (!poster) { setPreview(""); return; }
    const imageUrl = URL.createObjectURL(poster);
    setPreview(imageUrl);
    return () => URL.revokeObjectURL(imageUrl);
  }, [poster]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));

    // Hanya reset jika field yang diubah adalah venue
    if (name === "venue") {
      setSelectedLocation(null);
      setVenueImage(null);
    }
  };

  const handleCategoryChange = (index, field, value) => {
    setCategories((previous) =>
      previous.map((category, i) => (i === index ? { ...category, [field]: value } : category))
    );
  };

  const addCategory = () => setCategories((previous) => [...previous, createCategory()]);

  const removeCategory = (index) => {
    if (categories.length === 1) { setError("Minimal harus ada satu kategori tiket."); return; }
    setCategories((previous) => previous.filter((_, i) => i !== index));
    setError("");
  };

  const handlePosterChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("File poster harus berupa gambar."); e.target.value = ""; return; }
    if (file.size > 5 * 1024 * 1024) { setError("Ukuran poster maksimal 5MB."); e.target.value = ""; return; }
    setError("");
    setPoster(file);
  };

  const searchLocation = async () => {
    const query = locationQuery.trim();
    if (!query) { setError("Masukkan nama venue atau lokasi yang ingin dicari."); return; }

    try {
      setSearchingLocation(true);
      setError("");
      setLocationResults([]);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(query)}`,
        { headers: { Accept: "application/json" } }
      );
      if (!response.ok) throw new Error("Pencarian lokasi gagal.");
      const results = await response.json();
      if (!results.length) { setError("Lokasi tidak ditemukan. Coba gunakan nama venue atau kota yang lebih lengkap."); return; }
      setLocationResults(results);
    } catch (err) {
      setError(err.message || "Gagal mencari lokasi.");
    } finally {
      setSearchingLocation(false);
    }
  };

  const selectLocation = async (place) => {
    const address = place.address || {};
    const city = address.city || address.town || address.municipality || address.county || address.state || "";
    const venueName = place.name || place.display_name.split(",")[0];

    setSelectedLocation(place);
    setLocationResults([]);
    setLocationQuery(place.display_name);
    setForm((previous) => ({ ...previous, venue: venueName, location: city || previous.location }));

    try {
      setIsLoadingImage(true);
      setVenueImage(null);
      let keyword = venueName.replace(/\(.*?\)/g, "").trim();
      if (keyword.length < 5 && city) keyword = `${keyword} ${city}`;

      const wikiResponse = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(keyword)}&gsrlimit=1&prop=pageimages&piprop=original&format=json&origin=*&redirects=1`
      );
      const wikiData = await wikiResponse.json();
      if (wikiData.query && wikiData.query.pages) {
        const pages = wikiData.query.pages;
        const pageId = Object.keys(pages)[0];
        if (pages[pageId].original && pages[pageId].original.source) {
          setVenueImage(pages[pageId].original.source);
        }
      }
    } catch (err) {
      console.log("Pencarian foto venue gagal.");
    } finally {
      setIsLoadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim()) return setError("Judul konser wajib diisi.");
    if (!form.artist.trim()) return setError("Nama artis wajib diisi.");
    if (!form.location.trim()) return setError("Lokasi konser wajib diisi.");
    if (!form.venue.trim()) return setError("Nama venue wajib diisi.");
    if (!form.event_date) return setError("Tanggal konser wajib diisi.");
    if (!form.event_time) return setError("Jam konser wajib diisi.");
    if (!categories.length) return setError("Tambahkan minimal satu kategori tiket.");

    const categoryNames = categories.map((c) => c.name.trim().toLowerCase());
    if (categoryNames.some((name) => !name)) return setError("Nama setiap kategori tiket wajib diisi.");
    if (new Set(categoryNames).size !== categoryNames.length) return setError("Nama kategori tiket tidak boleh sama.");

    for (const category of categories) {
      if (category.price === "" || !Number.isFinite(Number(category.price)) || Number(category.price) < 0) {
        return setError(`Harga kategori ${category.name} tidak valid.`);
      }
      if (category.quota === "" || !Number.isInteger(Number(category.quota)) || Number(category.quota) <= 0) {
        return setError(`Kuota kategori ${category.name} harus lebih dari 0.`);
      }
    }

    const totalQuota = categories.reduce((total, c) => total + Number(c.quota), 0);
    const lowestPrice = Math.min(...categories.map((c) => Number(c.price)));

    try {
      setLoading(true);
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => formData.append(key, value));
      formData.append("price", String(lowestPrice));
      formData.append("available_tickets", String(totalQuota));
      formData.append("categories", JSON.stringify(categories.map((c) => ({
        name: c.name.trim(), price: Number(c.price), quota: Number(c.quota),
        description: c.description.trim(), benefits: c.benefits.trim(),
      }))));

      if (selectedLocation) {
        formData.append("venue_address", selectedLocation.display_name);
        formData.append("latitude", selectedLocation.lat);
        formData.append("longitude", selectedLocation.lon);
      }

      if (poster) formData.append("image", poster);
      
      // --- TAMBAHAN BARU: Kirim foto venue ke backend ---
      if (venueImage) formData.append("venue_image", venueImage);

      const result = await apiRequest("/concerts", { method: "POST", body: formData });
      alert(result.message || "Event berhasil disimpan sebagai Draft.");
      router.push("/organizer/events");
    } catch (err) {
      setError(err.message || "Gagal menyimpan event.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full rounded-xl border border-[#E6DCCB] bg-[#FDFBF7] px-4 py-3 text-sm text-[#17111F] placeholder:text-[#B3A998] outline-none transition-all hover:border-[#D9C9A8] focus:border-[#C29B4F] focus:bg-white focus:ring-4 focus:ring-[#C29B4F]/15";
  const labelClass = "mb-2 block text-[13px] font-semibold text-[#3A2F45]";

  const totalQuota = categories.reduce((total, c) => total + (Number(c.quota) || 0), 0);
  const lowestPrice = categories.length
    ? Math.min(...categories.map((c) => (c.price === "" ? Infinity : Number(c.price))))
    : 0;

  const formatRupiah = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number.isFinite(value) ? value : 0);

  const mapQuery = selectedLocation ? selectedLocation.display_name : [form.venue, form.location].filter(Boolean).join(", ");
  const googleMapUrl = mapQuery ? `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed` : "";

  const categoriesValid = categories.length > 0 && categories.every((c) => c.name.trim() && c.price !== "" && Number(c.price) >= 0 && c.quota !== "" && Number(c.quota) > 0);
  const checklist = [
    { label: "Judul & artis", done: !!form.title.trim() && !!form.artist.trim() },
    { label: "Tanggal & jam", done: !!form.event_date && !!form.event_time },
    { label: "Kota & venue", done: !!form.location.trim() && !!form.venue.trim() },
    { label: "Kategori tiket", done: categoriesValid },
  ];
  const doneCount = checklist.filter((c) => c.done).length;
  const progress = Math.round((doneCount / checklist.length) * 100);

  const prettyDate = form.event_date
    ? new Date(`${form.event_date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : "Tanggal belum dipilih";

  const sectionHead = (Icon, title, subtitle) => (
    <div className="mb-6 flex items-center gap-3.5 border-b border-[#F1E9D8] pb-5">
      <div className={chipClass}><Icon size={20} /></div>
      <div>
        <h2 className={titleClass}>{title}</h2>
        <p className={subtitleClass}>{subtitle}</p>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-7 pb-14 pt-6">
      {/* HEADER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E1727] via-[#17111F] to-[#0F0A15] px-6 py-7 shadow-lg ring-1 ring-[#D9B872]/15 sm:px-9 sm:py-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#D9B872]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-[#7541A6]/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link href="/organizer/events" className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-[#B9AEC4] transition hover:text-[#E4C887]">
              <ArrowLeft size={16} /> Kembali ke event
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[32px]">Buat event baru</h1>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#A99FB5]">Lengkapi informasi event sebelum menyimpannya.</p>
          </div>
          <div className="w-full sm:w-60">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold">
              <span className="text-[#B9AEC4]">Kelengkapan data</span>
              <span className="text-[#E4C887]">{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-[#DDBC78] to-[#C29B4F] transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {/* KOLOM UTAMA */}
          <div className="space-y-7 lg:col-span-8">
            {/* INFORMASI UTAMA + POSTER */}
            <section className={cardClass}>
              {sectionHead(Music2, "Informasi utama", "Detail dasar event, penampil, dan poster")}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-[210px_1fr]">
                {/* POSTER */}
                <div>
                  <div className="group relative flex aspect-[3/4] w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#DCCBA6] bg-[#FDFBF7] transition hover:border-[#C29B4F] hover:bg-[#FAF6EC]">
                    {preview ? (
                      <>
                        <img src={preview} alt="Preview poster" className="absolute inset-0 h-full w-full object-cover" />
                        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#120D19]/70 opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                          <RefreshCw size={24} className="mb-2 text-[#E4C887]" />
                          <p className="text-sm font-semibold text-white">Ganti poster</p>
                        </div>
                      </>
                    ) : (
                      <div className="p-4 text-center">
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#1E1727] to-[#120D19] text-[#D9B872] shadow-md ring-1 ring-[#D9B872]/25">
                          <ImageIcon size={22} />
                        </div>
                        <p className="text-sm font-bold text-[#17111F]">Upload poster</p>
                        <p className="mt-1.5 text-[11px] leading-4 text-[#8A7F72]">Gambar portrait<br />Maksimal 5MB</p>
                      </div>
                    )}
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePosterChange} className="absolute inset-0 z-20 cursor-pointer opacity-0" />
                  </div>
                  {poster ? (
                    <button type="button" onClick={() => setPoster(null)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100">
                      <Trash2 size={15} /> Hapus poster
                    </button>
                  ) : (
                    <p className="mt-3 text-center text-[11px] leading-4 text-[#9A8F80]">Dipakai sebagai thumbnail event</p>
                  )}
                </div>

                {/* FIELDS */}
                <div className="grid grid-cols-1 content-start gap-5">
                  <div>
                    <label className={labelClass}>Judul Konser <span className="text-[#C29B4F]">*</span></label>
                    <input name="title" value={form.title} onChange={handleChange} placeholder="Contoh: Hindia — Berdansalah" className={inputClass} required />
                  </div>
                  <div>
                    <label className={labelClass}>Artis / Line-up <span className="text-[#C29B4F]">*</span></label>
                    <input name="artist" value={form.artist} onChange={handleChange} placeholder="Nama artis atau line-up" className={inputClass} required />
                  </div>
                  <div>
                    <label className={labelClass}>Genre Musik</label>
                    <select name="genre" value={form.genre} onChange={handleChange} className={inputClass}>
                      <option value="">Pilih genre musik</option>
                      {genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </section>

            {/* WAKTU & LOKASI */}
            <section className={cardClass}>
              {sectionHead(MapPin, "Waktu & lokasi", "Tentukan waktu dan tempat event berlangsung")}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Tanggal <span className="text-[#C29B4F]">*</span></label>
                  <input type="date" name="event_date" value={form.event_date} onChange={handleChange} className={inputClass} required />
                </div>
                <div>
                  <label className={labelClass}>Jam <span className="text-[#C29B4F]">*</span></label>
                  <input type="time" name="event_time" value={form.event_time} onChange={handleChange} className={inputClass} required />
                </div>
                <div>
                  <label className={labelClass}>Kota <span className="text-[#C29B4F]">*</span></label>
                  <input name="location" value={form.location} onChange={handleChange} placeholder="Contoh: Jakarta" className={inputClass} required />
                </div>
                <div>
                  <label className={labelClass}>Nama Venue <span className="text-[#C29B4F]">*</span></label>
                  <input name="venue" value={form.venue} onChange={handleChange} placeholder="Contoh: Indonesia Arena" className={inputClass} required />
                </div>
              </div>

              {/* SEARCH LOCATION */}
              <div className="mt-6 rounded-xl border border-[#EADFC8] bg-[#FAF6EC] p-4 sm:p-5">
                <label className="mb-1 block text-sm font-semibold text-[#17111F]">Cari lokasi venue</label>
                <p className="mb-3 text-xs text-[#8A7F72]">Pilih lokasi dari hasil pencarian untuk mendapatkan titik peta yang lebih akurat.</p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input type="text" value={locationQuery} onChange={(e) => setLocationQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); searchLocation(); } }} placeholder="Cari gedung, arena, atau alamat..." className={inputClass} />
                  <button type="button" onClick={searchLocation} disabled={searchingLocation} className={`${goldButton} shrink-0`}>
                    {searchingLocation ? <RefreshCw size={16} className="animate-spin" /> : <Search size={16} />}
                    {searchingLocation ? "Mencari..." : "Cari lokasi"}
                  </button>
                </div>
                {locationResults.length > 0 && (
                  <div className="mt-3 divide-y divide-[#F1E9D8] overflow-hidden rounded-xl border border-[#EADFC8] bg-white shadow-sm">
                    {locationResults.map((place) => (
                      <button key={place.place_id} type="button" onClick={() => selectLocation(place)} className="flex w-full items-start gap-3 p-4 text-left transition hover:bg-[#FAF6EC]">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#17111F] text-[#D9B872]"><MapPin size={16} /></div>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-[#17111F]">{place.name || place.display_name.split(",")[0]}</span>
                          <span className="mt-1 block text-xs leading-5 text-[#8A7F72]">{place.display_name}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {selectedLocation && (
                  <div className="mt-3 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-emerald-800">Lokasi berhasil dipilih</p>
                      <p className="mt-1 text-xs leading-5 text-emerald-700">{selectedLocation.display_name}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* MAP + FOTO VENUE */}
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="overflow-hidden rounded-xl border border-[#EADFC8] bg-white">
                  <div className="flex items-center justify-between gap-3 border-b border-[#EADFC8] bg-[#FAF6EC] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <MapPin size={16} className="text-[#A8843E]" />
                      <p className="text-sm font-semibold text-[#17111F]">Peta lokasi</p>
                    </div>
                    {mapQuery && (
                      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A8843E] transition hover:text-[#7F6229]">
                        Buka Maps <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                  <div className="h-[260px]">
                    {mapQuery ? (
                      <iframe key={mapQuery} src={googleMapUrl} width="100%" height="100%" style={{ border: 0 }} loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" title="Peta Lokasi Venue" />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center bg-[#FDFBF7] px-6 text-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F3EBD9] text-[#A8843E]"><MapPin size={22} /></div>
                        <p className="text-sm font-semibold text-[#3A2F45]">Peta akan tampil di sini</p>
                        <p className="mt-1 text-xs text-[#8A7F72]">Masukkan venue atau kota dulu</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-[#EADFC8] bg-white">
                  <div className="flex items-center justify-between gap-3 border-b border-[#EADFC8] bg-[#FAF6EC] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <ImageIcon size={16} className="text-[#A8843E]" />
                      <p className="text-sm font-semibold text-[#17111F]">Foto venue</p>
                    </div>
                    {isLoadingImage && <RefreshCw size={15} className="animate-spin text-[#A8843E]" />}
                  </div>
                  <div className="relative flex h-[260px] items-center justify-center overflow-hidden bg-[#F6F1E6]">
                    {isLoadingImage ? (
                      <div className="animate-pulse p-5 text-center">
                        <ImageIcon size={32} className="mx-auto mb-3 text-[#C29B4F]/60" />
                        <p className="text-xs font-medium text-[#8A7F72]">Mencari foto venue...</p>
                      </div>
                    ) : venueImage ? (
                      <img src={venueImage} alt={`Foto ${form.venue}`} className="absolute inset-0 h-full w-full object-cover" onError={() => setVenueImage(null)} />
                    ) : (
                      <div className="flex flex-col items-center p-6 text-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#B3A998]"><ImageIcon size={22} /></div>
                        <p className="text-sm font-medium text-[#8A7F72]">{selectedLocation ? "Foto referensi venue tidak ditemukan." : "Pilih lokasi untuk melihat foto venue."}</p>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#120D19]/90 to-transparent px-5 pb-4 pt-10">
                      <p className="truncate text-sm font-semibold text-white">{form.venue || "Nama venue belum diisi"}</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* KATEGORI TIKET */}
            <section className={cardClass}>
              <div className="mb-6 flex flex-col gap-4 border-b border-[#F1E9D8] pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <div className={chipClass}><Ticket size={20} /></div>
                  <div>
                    <h2 className={titleClass}>Kategori tiket</h2>
                    <p className={subtitleClass}>Atur harga, kuota, dan benefit tiket</p>
                  </div>
                </div>
                <button type="button" onClick={addCategory} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D9B872]/60 bg-[#FAF3DF] px-4 py-2.5 text-sm font-semibold text-[#7F6229] transition hover:bg-[#F5E9C6]">
                  <Plus size={16} /> Tambah kategori
                </button>
              </div>
              <div className="space-y-4">
                {categories.map((category, index) => (
                  <div key={index} className="overflow-hidden rounded-xl border border-[#EADFC8] bg-white">
                    <div className="flex items-center justify-between bg-gradient-to-r from-[#1E1727] to-[#17111F] px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-b from-[#DDBC78] to-[#C29B4F] text-xs font-bold text-[#17111F]">{index + 1}</span>
                        <span className="truncate text-sm font-semibold text-white">{category.name || `Kategori ${index + 1}`}</span>
                      </div>
                      <button type="button" onClick={() => removeCategory(index)} disabled={categories.length === 1} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-white/10 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-30">
                        <Trash2 size={14} /> Hapus
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-5 p-4 sm:grid-cols-3 sm:p-5">
                      <div>
                        <label className={labelClass}>Nama kategori <span className="text-[#C29B4F]">*</span></label>
                        <input value={category.name} onChange={(e) => handleCategoryChange(index, "name", e.target.value)} placeholder="Reguler, VIP, VVIP" className={inputClass} required />
                      </div>
                      <div>
                        <label className={labelClass}>Harga tiket (Rp) <span className="text-[#C29B4F]">*</span></label>
                        <input type="number" min="0" value={category.price} onChange={(e) => handleCategoryChange(index, "price", e.target.value)} placeholder="150000" className={inputClass} required />
                      </div>
                      <div>
                        <label className={labelClass}>Kuota tiket <span className="text-[#C29B4F]">*</span></label>
                        <input type="number" min="1" value={category.quota} onChange={(e) => handleCategoryChange(index, "quota", e.target.value)} placeholder="500" className={inputClass} required />
                      </div>
                      <div className="sm:col-span-3">
                        <label className={labelClass}>Deskripsi singkat</label>
                        <input value={category.description} onChange={(e) => handleCategoryChange(index, "description", e.target.value)} placeholder="Area berdiri, area duduk..." className={inputClass} />
                      </div>
                      <div className="sm:col-span-3">
                        <label className={labelClass}>Benefit tiket</label>
                        <textarea value={category.benefits} onChange={(e) => handleCategoryChange(index, "benefits", e.target.value)} rows={3} placeholder="Akses masuk, merchandise, fasilitas..." className={`${inputClass} resize-y`} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* DESKRIPSI */}
            <section className={cardClass}>
              {sectionHead(Info, "Deskripsi event", "Informasi yang akan diketahui pengunjung")}
              <textarea name="description" value={form.description} onChange={handleChange} rows={7} placeholder="Tuliskan informasi lengkap mengenai konser, penampil, rangkaian acara, dan hal penting lainnya..." className={`${inputClass} resize-y leading-6`} />
            </section>
          </div>

          {/* KOLOM RINGKASAN */}
          <aside className="lg:sticky lg:top-6 lg:col-span-4">
            <div className="overflow-hidden rounded-2xl bg-gradient-to-b from-[#1E1727] to-[#120D19] shadow-xl ring-1 ring-[#D9B872]/20">
              <div className="p-6">
                <p className="text-xs font-semibold text-[#D9B872]">Pratinjau event</p>
                <h3 className="mt-3 line-clamp-2 text-xl font-bold leading-snug text-white">{form.title || "Judul konser"}</h3>
                <p className="mt-1 text-sm text-[#B9AEC4]">{form.artist || "Nama artis"}{form.genre ? ` • ${form.genre}` : ""}</p>
                <div className="mt-5 space-y-2.5 text-[13px] text-[#D6CEDD]">
                  <div className="flex items-start gap-2.5">
                    <Ticket size={15} className="mt-0.5 shrink-0 text-[#D9B872]" />
                    <span>{prettyDate}{form.event_time ? `, ${form.event_time} WIB` : ""}</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin size={15} className="mt-0.5 shrink-0 text-[#D9B872]" />
                    <span>{form.venue || "Venue belum diisi"}{form.location ? `, ${form.location}` : ""}</span>
                  </div>
                </div>
              </div>
              <div className="relative">
                <div className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-white" />
                <div className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-white" />
                <div className="border-t border-dashed border-white/15" />
              </div>
              <div className="grid grid-cols-2 gap-4 p-6">
                <div>
                  <p className="text-[11px] text-[#9A90A6]">Harga mulai dari</p>
                  <p className="mt-1 text-lg font-bold text-[#E4C887]">{formatRupiah(lowestPrice)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#9A90A6]">Total kuota</p>
                  <p className="mt-1 text-lg font-bold text-white">{totalQuota.toLocaleString("id-ID")}<span className="ml-1 text-xs font-medium text-[#9A90A6]">tiket</span></p>
                </div>
              </div>
              <div className="border-t border-white/10 bg-white/[0.03] px-6 py-5">
                <p className="mb-3 text-xs font-semibold text-[#B9AEC4]">Yang perlu dilengkapi</p>
                <ul className="space-y-2.5">
                  {checklist.map((item) => (
                    <li key={item.label} className="flex items-center gap-2.5 text-[13px]">
                      <span className={`flex h-5 w-5 items-center justify-center rounded-full transition ${item.done ? "bg-[#D9B872] text-[#17111F]" : "border border-white/20 text-transparent"}`}>
                        <CheckCircle2 size={13} />
                      </span>
                      <span className={item.done ? "text-white" : "text-[#9A90A6]"}>{item.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-3 p-6 pt-5">
                {error && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-[13px] font-medium text-red-200">
                    <Info size={16} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                <button type="submit" disabled={loading} className={`${goldButton} w-full py-3.5`}>
                  {loading ? <RefreshCw size={17} className="animate-spin" /> : <Save size={17} />}
                  {loading ? "Menyimpan..." : "Simpan event"}
                </button>
                <p className="text-center text-[11px] leading-4 text-[#9A90A6]">Event disimpan sebagai <span className="font-semibold text-[#E4C887]">Draft</span> dan bisa dikelola kembali.</p>
              </div>
            </div>
          </aside>
        </div>
      </form>
    </div>
  );
}