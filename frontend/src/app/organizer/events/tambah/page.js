
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import {
  ArrowLeft,
  MapPin,
  Image as ImageIcon,
  Music2,
  Upload,
  X,
  Save,
  RefreshCw,
  Building2,
  Info,
  Sparkles,
  Search,
  Loader2,
  Ticket,
  Plus,
  Trash2,
  CheckCircle2,
} from "lucide-react";

const initialForm = {
  title: "",
  artist: "",
  genre: "",
  event_date: "",
  event_time: "",
  event_time_end: "",
  location_name: "",
  location_address: "",
  description: "",
};

const inputClass =
  "w-full rounded-xl border border-[#E8E3EA] bg-[#FAF9FB] px-4 py-3.5 text-sm text-[#292333] outline-none transition placeholder:text-[#AAA3B0] hover:border-[#CFC3D8] focus:border-[#9670B5] focus:bg-white focus:ring-4 focus:ring-[#9670B5]/10";

const labelClass =
  "mb-2 block text-[13px] font-bold text-[#393143]";

function SectionHeader({ icon: Icon, title, description }) {
  return (
    <div className="flex items-center gap-3 border-b border-[#F0ECF2] px-5 py-5 md:px-7">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4EFF8] text-[#7541A6]">
        <Icon size={20} strokeWidth={1.8} />
      </div>

      <div>
        <h2 className="text-[15px] font-extrabold text-[#292333]">
          {title}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#918A99]">
          {description}
        </p>
      </div>
    </div>
  );
}

function UploadPanel({
  title,
  description,
  preview,
  onRemove,
  onChange,
  required = false,
  previewFit = "object-contain",
}) {
  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-[#393143]">
            {title}{" "}
            {required && (
              <span className="text-red-500">*</span>
            )}
          </p>

          <p className="mt-1 text-xs leading-relaxed text-[#918A99]">
            {description}
          </p>
        </div>

        {preview && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-red-500 transition hover:bg-red-50"
          >
            <Trash2 size={14} />
            Hapus
          </button>
        )}
      </div>

      <label
        className={`group relative flex h-[420px] min-h-[420px] w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed transition ${
          preview
            ? "border-[#D9CDE3] bg-[#FAF9FB]"
            : "border-[#DDD5E3] bg-[#FAF9FB] hover:border-[#A8843E] hover:bg-[#FBF9F5]"
        }`}
      >
        {preview ? (
          <>
            <img
              src={preview}
              alt={title}
              className={`absolute inset-0 h-full w-full ${previewFit} bg-[#F4F1F6]`}
            />

            <span className="absolute bottom-4 right-4 rounded-lg bg-[#24182D]/85 px-3 py-2 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">
              Ganti gambar
            </span>
          </>
        ) : (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#A8843E] shadow-sm transition group-hover:scale-105">
              <Upload size={28} />
            </div>

            <p className="mt-4 text-sm font-bold text-[#393143]">
              Klik untuk mengunggah gambar
            </p>

            <p className="mt-1 text-xs text-[#9A929F]">
              JPG, PNG, atau WebP · Maksimal 5 MB
            </p>
          </div>
        )}

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onChange}
          className="hidden"
        />
      </label>
    </div>
  );
}

export default function TambahEventPage() {
  const router = useRouter();

  const dropdownRef = useRef(null);
  const searchTimer = useRef(null);

  const [form, setForm] = useState(initialForm);

  const [poster, setPoster] = useState(null);
  const [posterPreview, setPosterPreview] = useState("");

  const [denah, setDenah] = useState(null);
  const [denahPreview, setDenahPreview] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const [selectedLocation, setSelectedLocation] = useState(null);

  const [buildingPhoto, setBuildingPhoto] = useState("");
  const [photoLoading, setPhotoLoading] = useState(false);

  const [ticketCategories, setTicketCategories] = useState([
    {
      id: "cat-1",
      name: "Reguler",
      price: "",
      quota: "",
      benefit: "",
    },
  ]);

  useEffect(() => {
    return () => {
      if (posterPreview) {
        URL.revokeObjectURL(posterPreview);
      }

      if (denahPreview) {
        URL.revokeObjectURL(denahPreview);
      }

      clearTimeout(searchTimer.current);
    };
  }, [posterPreview, denahPreview]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setShowDropdown(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  // Pencarian lokasi menggunakan OpenStreetMap
  useEffect(() => {
    const query = searchQuery.trim();

    if (query.length < 3) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    clearTimeout(searchTimer.current);

    searchTimer.current = setTimeout(async () => {
      setIsSearching(true);

      try {
        const url =
          `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=id&q=${encodeURIComponent(query)}`;

        const response = await fetch(url, {
          headers: {
            "Accept-Language": "id",
          },
        });

        if (!response.ok) {
          throw new Error(
            "Pencarian lokasi belum bisa dilakukan. Coba lagi."
          );
        }

        const data = await response.json();

        setSearchResults(
          Array.isArray(data) ? data : []
        );

        setShowDropdown(true);
      } catch (err) {
        setSearchResults([]);
        setError(
          err.message || "Gagal mencari lokasi."
        );
      } finally {
        setIsSearching(false);
      }
    }, 1000);

    return () => {
      clearTimeout(searchTimer.current);
    };
  }, [searchQuery]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Membuat preview gambar
  const createImagePreview = (
    file,
    setter,
    previewSetter
  ) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 5 MB.");
      return;
    }

    setError("");

    previewSetter(URL.createObjectURL(file));
    setter(file);
  };

  const handlePosterChange = (e) => {
    createImagePreview(
      e.target.files?.[0],
      setPoster,
      setPosterPreview
    );

    e.target.value = "";
  };

  const handleDenahChange = (e) => {
    createImagePreview(
      e.target.files?.[0],
      setDenah,
      setDenahPreview
    );

    e.target.value = "";
  };

  const removePoster = () => {
    if (posterPreview) {
      URL.revokeObjectURL(posterPreview);
    }

    setPoster(null);
    setPosterPreview("");
  };

  const removeDenah = () => {
    if (denahPreview) {
      URL.revokeObjectURL(denahPreview);
    }

    setDenah(null);
    setDenahPreview("");
  };

  // Mencari foto venue dari Wikimedia Commons
  const findVenuePhoto = async (venueName) => {
    setPhotoLoading(true);
    setBuildingPhoto("");

    try {
      const url =
        `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(venueName)}&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=900&format=json&origin=*`;

      const response = await fetch(url);

      if (!response.ok) return;

      const data = await response.json();

      const pages = Object.values(
        data.query?.pages || {}
      );

      const image = pages.find(
        (page) =>
          page.imageinfo?.[0]?.thumburl ||
          page.imageinfo?.[0]?.url
      );

      if (image) {
        setBuildingPhoto(
          image.imageinfo[0].thumburl ||
          image.imageinfo[0].url
        );
      }
    } catch {
      // Foto venue bersifat opsional.
    } finally {
      setPhotoLoading(false);
    }
  };

  // Memilih lokasi dari hasil pencarian
  const selectLocation = (item) => {
    const address = item.address || {};

    const addressParts = [
      address.road ||
        address.pedestrian ||
        address.footway,

      address.suburb ||
        address.neighbourhood ||
        address.quarter,

      address.city ||
        address.town ||
        address.village ||
        address.municipality,

      address.state,
      address.postcode,
      address.country,
    ].filter(Boolean);

    const fullAddress = addressParts.length
      ? [...new Set(addressParts)].join(", ")
      : item.display_name || "";

    const venueName =
      item.name ||
      item.namedetails?.name ||
      item.display_name?.split(",")[0] ||
      searchQuery.trim();

    const location = {
      name: venueName,
      address: fullAddress,
      displayName: item.display_name,
    };

    setSelectedLocation(location);

    setForm((previous) => ({
      ...previous,
      location_name: venueName,
      location_address: fullAddress,
    }));

    setSearchQuery(venueName);
    setShowDropdown(false);
    setError("");

    findVenuePhoto(venueName);
  };

  const clearLocation = () => {
    setSelectedLocation(null);
    setBuildingPhoto("");

    setForm((previous) => ({
      ...previous,
      location_name: "",
      location_address: "",
    }));

    setSearchQuery("");
  };

  // Menambah kategori tiket
  const addCategory = () => {
    setTicketCategories((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        name: "",
        price: "",
        quota: "",
        benefit: "",
      },
    ]);
  };

  const removeCategory = (id) => {
    setTicketCategories((previous) =>
      previous.filter((cat) => cat.id !== id)
    );
  };

  const handleCategoryChange = (
    id,
    field,
    value
  ) => {
    setTicketCategories((previous) =>
      previous.map((cat) =>
        cat.id === id
          ? {
              ...cat,
              [field]: value,
            }
          : cat
      )
    );
  };

  // Menyimpan event
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (
      !form.title.trim() ||
      !form.artist.trim() ||
      !form.event_date ||
      !form.event_time ||
      !form.location_name.trim()
    ) {
      setError(
        "Harap lengkapi Nama Event, Artis, Tanggal, Waktu Mulai, dan Lokasi."
      );
      return;
    }

    if (!selectedLocation) {
      setError(
        "Pilih lokasi dari hasil pencarian agar nama dan alamat venue terisi dengan benar."
      );
      return;
    }

    if (!denah) {
      setError("Harap unggah foto denah venue.");
      return;
    }

    const invalidCat = ticketCategories.find(
      (cat) =>
        !cat.name.trim() ||
        cat.price === "" ||
        cat.quota === "" ||
        Number(cat.price) < 0 ||
        Number(cat.quota) < 1
    );

    if (invalidCat) {
      setError(
        "Nama, harga, dan kuota tiket wajib diisi dengan benar untuk semua kategori."
      );
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData();

      formData.append("title", form.title.trim());
      formData.append("artist", form.artist.trim());
      formData.append("genre", form.genre.trim());
      formData.append("event_date", form.event_date);
      formData.append("event_time", form.event_time);
      formData.append("event_time_end", form.event_time_end);

      formData.append(
        "venue",
        form.location_name.trim()
      );

      formData.append(
        "location",
        form.location_address.trim() ||
          form.location_name.trim()
      );

      formData.append(
        "description",
        form.description.trim()
      );

      if (poster) {
        formData.append("image", poster);
      }

      if (buildingPhoto) {
        formData.append("venue_image", buildingPhoto);
      }

      if (denah) {
        formData.append("venue_map_image", denah);
      }

      const formattedCategories =
        ticketCategories.map((cat) => ({
          name: cat.name.trim(),
          price: Number(cat.price),
          quota: Number(cat.quota),
          zone: "ALL",
          zone_type: "SEATING",
          benefits: cat.benefit.trim(),
        }));

      formData.append(
        "categories",
        JSON.stringify(formattedCategories)
      );

      formData.append("venue_layout", "rectangle");

      formData.append(
        "venue_layout_config",
        JSON.stringify({
          template: "rectangle",
          zones: [],
        })
      );

      const result = await apiRequest(
        "/concerts",
        {
          method: "POST",
          body: formData,
        }
      );

      if (result.success === false) {
        throw new Error(
          result.message || "Gagal menyimpan event."
        );
      }

      router.push("/organizer/events");
    } catch (err) {
      setError(
        err.message || "Gagal menyimpan event."
      );
    } finally {
      setSaving(false);
    }
  };

  // Tanggal minimal adalah hari ini
  const today = new Date();

  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-14">
      {/* HEADER */}
      <div>
        <Link
          href="/organizer/events"
          className="mb-4 inline-flex items-center gap-2 text-xs font-bold text-[#8061A0] transition hover:text-[#50316D]"
        >
          <ArrowLeft size={15} />
          Kembali ke Daftar Event
        </Link>

        <div className="relative overflow-hidden rounded-3xl bg-[#24182D] px-6 py-8 text-white shadow-[0_12px_35px_rgba(36,24,45,0.12)] md:px-9 md:py-9">
          <div className="relative max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#C4A46C]/25 bg-[#C4A46C]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#E4CC9C]">
              <Sparkles size={12} />
              Organizer Workspace
            </div>

            <h1 className="text-2xl font-black tracking-tight md:text-3xl">
              Buat Event Baru
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-white/65">
              Lengkapi informasi event, pilih lokasi venue,
              lalu atur kategori tiket dan materi promosi.
            </p>
          </div>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700">
          <Info size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        {/* 1. INFORMASI EVENT */}
        <section className="overflow-visible rounded-2xl border border-[#EAE5ED] bg-white shadow-sm">
          <SectionHeader
            icon={Music2}
            title="1. Informasi Event"
            description="Informasi utama mengenai event yang akan dibuat."
          />

          <div className="grid gap-x-6 gap-y-5 p-5 md:grid-cols-2 md:p-7">
            <div>
              <label className={labelClass}>
                Nama Event <span className="text-red-500">*</span>
              </label>

              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Contoh: Hindia - Tur Perayaan"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Nama Artis <span className="text-red-500">*</span>
              </label>

              <input
                name="artist"
                value={form.artist}
                onChange={handleChange}
                placeholder="Contoh: Hindia"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Genre Musik
              </label>

              <select
                name="genre"
                value={form.genre}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Pilih genre</option>
                <option value="Pop">Pop</option>
                <option value="Rock">Rock</option>
                <option value="Indie">Indie</option>
                <option value="Jazz">Jazz</option>
                <option value="R&B">R&B</option>
                <option value="Hip Hop">Hip Hop</option>
                <option value="Electronic">Electronic</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>
                Tanggal Event <span className="text-red-500">*</span>
              </label>

              <input
                type="date"
                name="event_date"
                value={form.event_date}
                onChange={handleChange}
                min={minDate}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Waktu Mulai <span className="text-red-500">*</span>
              </label>

              <input
                type="time"
                name="event_time"
                value={form.event_time}
                onChange={handleChange}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className={labelClass}>
                Waktu Selesai
              </label>

              <input
                type="time"
                name="event_time_end"
                value={form.event_time_end}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>
                Deskripsi Event
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                placeholder="Ceritakan informasi mengenai konser..."
                className={`${inputClass} resize-y`}
              />
            </div>
          </div>
        </section>

        {/* 2. LOKASI EVENT */}
        <section className="overflow-visible rounded-2xl border border-[#EAE5ED] bg-white shadow-sm">
          <SectionHeader
            icon={Building2}
            title="2. Lokasi Event"
            description="Cari nama stadion atau venue. Nama dan alamat akan terisi otomatis dari hasil pencarian."
          />

          <div className="space-y-5 p-5 md:p-7">
            {/* PENCARIAN LOKASI */}
            <div
              className="relative"
              ref={dropdownRef}
            >
              <label className={labelClass}>
                Cari Stadion / Gedung / Venue{" "}
                <span className="text-red-500">*</span>
              </label>

              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9A8BA5]"
                />

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSelectedLocation(null);
                    setBuildingPhoto("");

                    setForm((prev) => ({
                      ...prev,
                      location_name: "",
                      location_address: "",
                    }));
                  }}
                  onFocus={() =>
                    searchResults.length > 0 &&
                    setShowDropdown(true)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                    }
                  }}
                  placeholder="Ketik contoh: Stadion Gelora Bung Karno"
                  className={`${inputClass} pl-11 pr-12`}
                  autoComplete="off"
                />

                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9A8BA5]">
                  {isSearching ? (
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                  ) : (
                    <Search size={18} />
                  )}
                </div>
              </div>

              <p className="mt-2 text-[11px] text-[#918A99]">
                Ketik minimal 3 karakter. Pilih salah satu hasil
                agar nama dan alamat venue terisi otomatis.
              </p>

              {/* HASIL PENCARIAN */}
              {showDropdown && (
                <div className="absolute z-30 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-[#EAE5ED] bg-white shadow-xl">
                  {searchResults.length > 0 ? (
                    searchResults.map((item) => (
                      <button
                        key={`${item.osm_type}-${item.osm_id}`}
                        type="button"
                        onClick={() => selectLocation(item)}
                        className="flex w-full items-start gap-3 border-b border-[#F0ECF2] px-4 py-3.5 text-left transition last:border-0 hover:bg-[#FAF8FC]"
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F4EFF8] text-[#7541A6]">
                          <MapPin size={17} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold text-[#292333]">
                            {item.name ||
                              item.display_name?.split(",")[0]}
                          </span>

                          <span className="mt-1 block text-xs leading-relaxed text-[#918A99]">
                            {item.display_name}
                          </span>
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-5 text-center text-sm text-[#918A99]">
                      {isSearching
                        ? "Sedang mencari lokasi..."
                        : "Lokasi belum ditemukan. Coba kata kunci lain."}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* LOKASI TERPILIH */}
            {selectedLocation ? (
              <div className="space-y-5 rounded-2xl border border-[#DCD0E6] bg-[#FCFAFD] p-4 md:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEE6F5] text-[#7541A6]">
                      <CheckCircle2 size={20} />
                    </div>

                    <div>
                      <p className="text-sm font-extrabold text-[#292333]">
                        Lokasi berhasil dipilih
                      </p>

                      <p className="mt-1 text-xs text-[#918A99]">
                        Periksa kembali alamat venue sebelum
                        menyimpan event.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={clearLocation}
                    className="inline-flex items-center gap-1.5 self-start rounded-lg px-3 py-2 text-xs font-bold text-red-500 transition hover:bg-red-50"
                  >
                    <X size={14} />
                    Ganti lokasi
                  </button>
                </div>

                {/* NAMA DAN ALAMAT VENUE */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="flex flex-col">
                    <label className={labelClass}>
                      Nama Lokasi / Gedung
                    </label>

                    <textarea
                      name="location_name"
                      value={form.location_name}
                      onChange={handleChange}
                      rows={7}
                      placeholder="Masukkan nama lokasi atau gedung"
                      className={`${inputClass} min-h-[220px] flex-1 resize-y text-base leading-7`}
                      required
                    />
                  </div>

                  <div className="flex flex-col">
                    <label className={labelClass}>
                      Alamat Lengkap
                    </label>

                    <textarea
                      name="location_address"
                      value={form.location_address}
                      onChange={handleChange}
                      rows={7}
                      placeholder="Masukkan alamat lengkap venue"
                      className={`${inputClass} min-h-[220px] flex-1 resize-y text-base leading-7`}
                    />
                  </div>
                </div>

                {/* FOTO VENUE */}
                <div className="w-full">
                  <p className={labelClass}>
                    Foto Venue (Opsional)
                  </p>

                  <div className="flex h-[420px] min-h-[420px] w-full items-center justify-center overflow-hidden rounded-xl border border-[#EAE5ED] bg-white">
                    {buildingPhoto ? (
                      <img
                        src={buildingPhoto}
                        alt={`Foto ${selectedLocation.name}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="px-5 py-8 text-center">
                        {photoLoading ? (
                          <Loader2
                            className="mx-auto animate-spin text-[#9670B5]"
                            size={24}
                          />
                        ) : (
                          <ImageIcon
                            className="mx-auto text-[#B6AABD]"
                            size={28}
                          />
                        )}

                        <p className="mt-3 text-xs font-semibold text-[#716A79]">
                          {photoLoading
                            ? "Mencari foto venue..."
                            : "Foto venue belum tersedia"}
                        </p>

                        <p className="mt-1 text-[11px] text-[#A39AA9]">
                          Kamu tetap bisa melanjutkan tanpa foto venue.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#DDD5E3] bg-[#FAF9FB] px-5 py-8 text-center">
                <MapPin
                  size={25}
                  className="mx-auto text-[#A998B5]"
                />

                <p className="mt-2 text-sm font-bold text-[#51475A]">
                  Belum ada lokasi yang dipilih
                </p>

                <p className="mt-1 text-xs text-[#918A99]">
                  Hasil pencarian venue akan muncul di bawah
                  kolom pencarian.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 3. INFORMASI TIKET DAN DENAH */}
        <section className="overflow-hidden rounded-2xl border border-[#EAE5ED] bg-white shadow-sm">
          <SectionHeader
            icon={Ticket}
            title="3. Informasi Tiket & Denah"
            description="Unggah denah venue dan atur kategori tiket yang tersedia."
          />

          <div className="space-y-7 p-5 md:p-7">
            <UploadPanel
              title="Foto Denah Venue"
              description="Unggah denah area atau pembagian zona tempat duduk. Area unggah menggunakan lebar penuh."
              preview={denahPreview}
              onRemove={removeDenah}
              onChange={handleDenahChange}
              required
              previewFit="object-contain"
            />

            <div className="border-t border-[#F0ECF2] pt-6">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#393143]">
                    Kategori Tiket
                  </h3>

                  <p className="mt-1 text-xs text-[#918A99]">
                    Tentukan nama kategori, harga, kuota,
                    dan benefit tiket.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addCategory}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F4EFF8] px-3 py-2.5 text-xs font-bold text-[#7541A6] transition hover:bg-[#E8DEF1]"
                >
                  <Plus size={14} />
                  Tambah Kategori
                </button>
              </div>

              <div className="space-y-4">
                {ticketCategories.map((cat, idx) => (
                  <div
                    key={cat.id}
                    className="rounded-xl border border-[#EAE5ED] bg-[#FAF9FB] p-4 md:p-5"
                  >
                    <div className="mb-4 flex items-center gap-3 border-b border-[#EAE5ED] pb-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#9670B5] text-xs font-bold text-white">
                        {idx + 1}
                      </div>

                      <h4 className="text-sm font-bold text-[#292333]">
                        Kategori {idx + 1}
                      </h4>

                      {ticketCategories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCategory(cat.id)}
                          className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-red-500 hover:underline"
                        >
                          <Trash2 size={14} />
                          Hapus
                        </button>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>
                          Nama Kategori{" "}
                          <span className="text-red-500">*</span>
                        </label>

                        <input
                          value={cat.name}
                          onChange={(e) =>
                            handleCategoryChange(
                              cat.id,
                              "name",
                              e.target.value
                            )
                          }
                          placeholder="Contoh: VIP, Festival, Reguler"
                          className={inputClass}
                          required
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          Harga (Rp){" "}
                          <span className="text-red-500">*</span>
                        </label>

                        <input
                          type="number"
                          min="0"
                          value={cat.price}
                          onChange={(e) =>
                            handleCategoryChange(
                              cat.id,
                              "price",
                              e.target.value
                            )
                          }
                          placeholder="150000"
                          className={inputClass}
                          required
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          Kuota Tiket{" "}
                          <span className="text-red-500">*</span>
                        </label>

                        <input
                          type="number"
                          min="1"
                          value={cat.quota}
                          onChange={(e) =>
                            handleCategoryChange(
                              cat.id,
                              "quota",
                              e.target.value
                            )
                          }
                          placeholder="100"
                          className={inputClass}
                          required
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          Benefit (Opsional)
                        </label>

                        <input
                          value={cat.benefit}
                          onChange={(e) =>
                            handleCategoryChange(
                              cat.id,
                              "benefit",
                              e.target.value
                            )
                          }
                          placeholder="Contoh: Dapat T-Shirt"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. POSTER EVENT */}
        <section className="overflow-hidden rounded-2xl border border-[#EAE5ED] bg-white shadow-sm">
          <SectionHeader
            icon={ImageIcon}
            title="4. Poster Event"
            description="Unggah poster promosi event. Area unggah dan pratinjau menggunakan lebar penuh."
          />

          <div className="p-5 md:p-7">
            <UploadPanel
              title="Poster Konser"
              description="Gunakan poster dengan informasi event yang jelas. Format JPG, PNG, atau WebP."
              preview={posterPreview}
              onRemove={removePoster}
              onChange={handlePosterChange}
              previewFit="object-contain"
            />
          </div>
        </section>

        {/* TOMBOL SIMPAN */}
        <div className="flex flex-col-reverse justify-between gap-3 border-t border-[#ECE8EF] pt-6 sm:flex-row sm:items-center">
          <Link
            href="/organizer/events"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E8E3EA] bg-white px-6 py-3.5 text-sm font-bold text-[#716A79] transition hover:border-[#CFC3D8] hover:bg-[#FAF9FB]"
          >
            <ArrowLeft size={16} />
            Batal
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#24182D] px-7 py-3.5 text-sm font-bold text-white shadow-[0_6px_16px_rgba(36,24,45,0.16)] transition hover:bg-[#3A2945] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <RefreshCw
                size={17}
                className="animate-spin"
              />
            ) : (
              <Save size={17} />
            )}

            {saving ? "Menyimpan..." : "Simpan Event"}
          </button>
        </div>
      </form>
    </div>
  );
}
