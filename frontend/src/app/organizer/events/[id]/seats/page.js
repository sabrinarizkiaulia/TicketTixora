
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Armchair,
  RefreshCw,
  Plus,
  Ticket,
  AlertCircle,
  CheckCircle2,
  Info,
  LayoutGrid,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

function getToken() {
  if (typeof window === "undefined") return null;

  return (
    localStorage.getItem("tixora_token") ||
    localStorage.getItem("token")
  );
}

async function apiFetch(endpoint, options = {}) {
  const token = getToken();

  if (!token) {
    throw new Error("Sesi login tidak ditemukan. Silakan login kembali.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
    cache: "no-store",
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("Respons server tidak valid.");
  }

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Permintaan ke server gagal.");
  }

  return result;
}

function unwrapArray(result) {
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.data?.seats)) return result.data.seats;
  if (Array.isArray(result?.seats)) return result.seats;
  if (Array.isArray(result?.data?.data)) return result.data.data;

  return [];
}

function getSeatCode(seat) {
  if (typeof seat === "string") return seat;

  return (
    seat?.seat_code ||
    seat?.code ||
    seat?.name ||
    ""
  );
}

function getSeatStatus(seat) {
  if (typeof seat === "string") return "AVAILABLE";

  return String(seat?.status || "AVAILABLE").toUpperCase();
}

function getPrefix(categoryName) {
  const name = String(categoryName || "REGULER").toUpperCase();

  if (name.includes("VVIP")) return "VVIP";
  if (name.includes("VIP")) return "VIP";
  if (name.includes("REG")) return "REG";

  const prefix = name
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 5);

  return prefix || "SEAT";
}

function generateSeatCodes(category, existingSeats, amount) {
  const prefix = getPrefix(category.name);

  const existingCodes = new Set(
    existingSeats.map((seat) => getSeatCode(seat).toUpperCase())
  );

  const generated = [];
  let number = 1;

  while (generated.length < amount) {
    const code = `${prefix}-${String(number).padStart(3, "0")}`;

    if (!existingCodes.has(code)) {
      generated.push(code);
      existingCodes.add(code);
    }

    number += 1;

    if (number > 100000) {
      throw new Error("Gagal membuat kode kursi otomatis.");
    }
  }

  return generated;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export default function OrganizerSeatManagementPage() {
  const params = useParams();
  const searchParams = useSearchParams();

  const eventId = params?.id;
  const initialCategoryId = searchParams.get("category_id");

  const [event, setEvent] = useState(null);
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    initialCategoryId || ""
  );

  const [seats, setSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [creating, setCreating] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [customAmount, setCustomAmount] = useState("");

  const selectedCategory = useMemo(
    () =>
      categories.find(
        (category) => String(category.id) === String(selectedCategoryId)
      ) || null,
    [categories, selectedCategoryId]
  );

  const quota = Number(selectedCategory?.quota || 0);
  const totalSeats = seats.length;

  const availableSeats = seats.filter(
    (seat) => getSeatStatus(seat) === "AVAILABLE"
  ).length;

  const reservedSeats = seats.filter(
    (seat) => getSeatStatus(seat) === "RESERVED"
  ).length;

  const soldSeats = seats.filter(
    (seat) =>
      ["SOLD", "BOOKED"].includes(getSeatStatus(seat))
  ).length;

  const remainingSeats = Math.max(quota - totalSeats, 0);

  const fetchInitialData = useCallback(async () => {
    if (!eventId) return;

    setLoading(true);
    setError("");

    try {
      const [eventResult, categoryResult] = await Promise.all([
        apiFetch(`/concerts/${eventId}`),
        apiFetch(`/ticket-categories/concert/${eventId}`),
      ]);

      const eventData = eventResult.data;

      setEvent(
        eventData?.concert ||
        eventData?.event ||
        eventData
      );

      const categoryData = unwrapArray(categoryResult);

      setCategories(categoryData);

      setSelectedCategoryId((current) => {
        if (
          current &&
          categoryData.some(
            (category) => String(category.id) === String(current)
          )
        ) {
          return current;
        }

        if (
          initialCategoryId &&
          categoryData.some(
            (category) => String(category.id) === String(initialCategoryId)
          )
        ) {
          return initialCategoryId;
        }

        return categoryData.length ? String(categoryData[0].id) : "";
      });
    } catch (err) {
      console.error("Fetch seat page data error:", err);
      setError(err.message || "Gagal mengambil data event.");
    } finally {
      setLoading(false);
    }
  }, [eventId, initialCategoryId]);

  const fetchSeats = useCallback(async () => {
    if (!eventId || !selectedCategoryId) {
      setSeats([]);
      return;
    }

    setLoadingSeats(true);
    setError("");

    try {
      const result = await apiFetch(
        `/seats?concert_id=${eventId}&ticket_category_id=${selectedCategoryId}`
      );

      setSeats(unwrapArray(result));
    } catch (err) {
      console.error("Fetch seats error:", err);
      setSeats([]);
      setError(err.message || "Gagal mengambil data kursi.");
    } finally {
      setLoadingSeats(false);
    }
  }, [eventId, selectedCategoryId]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    if (selectedCategoryId) {
      fetchSeats();
    } else {
      setSeats([]);
    }
  }, [selectedCategoryId, fetchSeats]);

  const handleCreateSeats = async () => {
    if (!selectedCategory) {
      setError("Pilih kategori tiket terlebih dahulu.");
      return;
    }

    if (remainingSeats <= 0) {
      setError("Jumlah kursi sudah mencapai kuota kategori.");
      return;
    }

    const amount = Number(customAmount || remainingSeats);

    if (
      !Number.isInteger(amount) ||
      amount <= 0 ||
      amount > remainingSeats
    ) {
      setError(
        `Jumlah kursi harus berupa bilangan bulat antara 1 sampai ${remainingSeats}.`
      );
      return;
    }

    const confirmed = window.confirm(
      `Buat ${amount} kursi baru untuk kategori ${selectedCategory.name}?`
    );

    if (!confirmed) return;

    setCreating(true);
    setError("");
    setSuccess("");

    try {
      const seatCodes = generateSeatCodes(
        selectedCategory,
        seats,
        amount
      );

      const result = await apiFetch("/seats", {
        method: "POST",
        body: JSON.stringify({
          concert_id: Number(eventId),
          ticket_category_id: Number(selectedCategoryId),
          seat_codes: seatCodes,
        }),
      });

      setSuccess(
        result.message ||
          `${seatCodes.length} kursi berhasil ditambahkan.`
      );

      setCustomAmount("");

      await fetchSeats();
    } catch (err) {
      console.error("Create seats error:", err);
      setError(err.message || "Gagal membuat kursi.");
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={32}
            className="mx-auto animate-spin text-[#7541A6]"
          />
          <p className="mt-3 text-sm text-slate-500">
            Memuat pengelolaan kursi...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* HEADER */}

      <section>
        <Link
          href={`/organizer/events/${eventId}`}
          className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#7541A6]"
        >
          <ArrowLeft size={17} />
          Kembali ke Detail Event
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-black text-[#1A1F2E]">
              Pengelolaan Kursi
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              {event?.title || "Event"} — buat dan pantau kursi berdasarkan kategori.
            </p>
          </div>

          <button
            onClick={fetchSeats}
            disabled={loadingSeats || !selectedCategoryId}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loadingSeats ? "animate-spin" : ""}
            />
            Refresh Kursi
          </button>
        </div>
      </section>

      {/* ERROR */}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-600" />

          <div className="flex-1 text-sm text-red-700">
            <p className="font-bold">Terjadi kesalahan</p>
            <p className="mt-1">{error}</p>
          </div>

          <button
            onClick={() => setError("")}
            className="text-xs font-bold text-red-600"
          >
            Tutup
          </button>
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <CheckCircle2
            size={20}
            className="mt-0.5 shrink-0 text-emerald-600"
          />

          <div className="flex-1 text-sm text-emerald-700">
            <p className="font-bold">Berhasil</p>
            <p className="mt-1">{success}</p>
          </div>

          <button
            onClick={() => setSuccess("")}
            className="text-xs font-bold text-emerald-600"
          >
            Tutup
          </button>
        </div>
      )}

      {/* PILIH KATEGORI */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Ticket className="text-[#7541A6]" size={19} />

          <h2 className="font-bold text-[#1A1F2E]">
            Pilih Kategori Tiket
          </h2>
        </div>

        {categories.length === 0 ? (
          <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
            Belum ada kategori tiket untuk event ini. Tambahkan kategori
            terlebih dahulu melalui menu Kelola Tiket.
          </div>
        ) : (
          <select
            value={selectedCategoryId}
            onChange={(e) => {
              setSelectedCategoryId(e.target.value);
              setCustomAmount("");
              setSuccess("");
              setError("");
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-[#7541A6] focus:ring-2 focus:ring-[#7541A6]/10"
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name} — {formatCurrency(category.price)}
              </option>
            ))}
          </select>
        )}
      </section>

      {selectedCategory && (
        <>
          {/* RINGKASAN */}

          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SummaryCard
              label="Kuota Kategori"
              value={quota}
              color="purple"
            />

            <SummaryCard
              label="Total Kursi"
              value={totalSeats}
              color="blue"
            />

            <SummaryCard
              label="Kursi Tersedia"
              value={availableSeats}
              color="green"
            />

            <SummaryCard
              label="Sisa Kuota"
              value={remainingSeats}
              color="amber"
            />
          </section>

          {/* FORM BUAT KURSI */}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5F0FA] text-[#7541A6]">
                <Plus size={22} />
              </div>

              <div>
                <h2 className="text-lg font-black text-[#1A1F2E]">
                  Buat Kursi Otomatis
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Kode kursi akan dibuat berdasarkan nama kategori.
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[#E9DDF3] bg-[#FAF7FC] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#7541A6]">
                Contoh kode kursi
              </p>

              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  `${getPrefix(selectedCategory.name)}-001`,
                  `${getPrefix(selectedCategory.name)}-002`,
                  `${getPrefix(selectedCategory.name)}-003`,
                ].map((code) => (
                  <span
                    key={code}
                    className="rounded-lg border border-[#E9DDF3] bg-white px-3 py-2 text-xs font-bold text-[#7541A6]"
                  >
                    {code}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Jumlah kursi yang ingin dibuat
                </label>

                <input
                  type="number"
                  min="1"
                  max={remainingSeats}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder={`Maksimal ${remainingSeats} kursi`}
                  disabled={remainingSeats <= 0}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#7541A6] focus:ring-2 focus:ring-[#7541A6]/10 disabled:bg-slate-100"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Kosongkan untuk membuat seluruh sisa kuota ({remainingSeats} kursi).
                </p>
              </div>

              <button
                onClick={handleCreateSeats}
                disabled={
                  creating ||
                  loadingSeats ||
                  remainingSeats <= 0 ||
                  categories.length === 0
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7541A6] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#62358F] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <Plus size={17} />
                )}

                {creating ? "Menyimpan..." : "Buat Kursi"}
              </button>
            </div>

            {remainingSeats <= 0 && (
              <p className="mt-4 flex items-center gap-2 text-sm font-medium text-emerald-700">
                <CheckCircle2 size={17} />
                Jumlah kursi sudah memenuhi kuota kategori.
              </p>
            )}
          </section>

          {/* DAFTAR KURSI */}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-black text-[#1A1F2E]">
                  <LayoutGrid size={19} className="text-[#7541A6]" />
                  Daftar Kursi
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Kategori {selectedCategory.name}
                </p>
              </div>

              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                {totalSeats} / {quota} kursi
              </span>
            </div>

            {/* LEGEND */}

            <div className="flex flex-wrap gap-4 border-b border-slate-100 px-5 py-4">
              <Legend color="bg-emerald-500" label="Tersedia" />
              <Legend color="bg-amber-500" label="Direservasi" />
              <Legend color="bg-red-500" label="Terjual" />
            </div>

            {loadingSeats ? (
              <div className="p-10 text-center">
                <RefreshCw
                  size={25}
                  className="mx-auto animate-spin text-[#7541A6]"
                />
                <p className="mt-3 text-sm text-slate-500">
                  Memuat daftar kursi...
                </p>
              </div>
            ) : seats.length === 0 ? (
              <div className="p-10 text-center">
                <Armchair
                  size={38}
                  className="mx-auto text-slate-300"
                />

                <h3 className="mt-3 font-bold text-slate-700">
                  Belum ada kursi
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Gunakan form di atas untuk membuat kursi kategori ini.
                </p>
              </div>
            ) : (
              <div className="p-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {seats.map((seat, index) => {
                    const code = getSeatCode(seat);
                    const status = getSeatStatus(seat);

                    let style = "border-emerald-200 bg-emerald-50 text-emerald-700";

                    if (status === "RESERVED") {
                      style = "border-amber-200 bg-amber-50 text-amber-700";
                    } else if (
                      ["SOLD", "BOOKED"].includes(status)
                    ) {
                      style = "border-red-200 bg-red-50 text-red-700";
                    }

                    return (
                      <div
                        key={seat.id || `${code}-${index}`}
                        className={`flex min-w-0 items-center gap-2 rounded-xl border p-3 ${style}`}
                      >
                        <Armchair size={17} className="shrink-0" />

                        <div className="min-w-0">
                          <p className="truncate text-xs font-black">
                            {code || `Kursi ${index + 1}`}
                          </p>

                          <p className="mt-0.5 text-[10px] font-semibold opacity-75">
                            {status.replaceAll("_", " ")}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 border-t border-slate-100 bg-slate-50">
              <BottomStat label="Tersedia" value={availableSeats} />
              <BottomStat label="Direservasi" value={reservedSeats} />
              <BottomStat label="Terjual" value={soldSeats} />
            </div>
          </section>

          {/* INFORMASI */}

          <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            <Info size={19} className="mt-0.5 shrink-0" />

            <div>
              <p className="font-bold">Informasi pengelolaan kursi</p>

              <ul className="mt-1 list-inside list-disc space-y-1 text-xs leading-5">
                <li>Kode kursi dibuat otomatis berdasarkan kategori tiket.</li>
                <li>Jumlah kursi tidak boleh melebihi kuota kategori.</li>
                <li>Kursi yang sudah direservasi atau terjual tidak boleh diubah sembarangan.</li>
                <li>Customer hanya dapat memilih kursi yang tersedia.</li>
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value, color }) {
  const styles = {
    purple: "bg-purple-50 text-purple-700",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold text-slate-500">{label}</p>

      <p className={`mt-2 text-2xl font-black ${styles[color].split(" ")[1]}`}>
        {Number(value || 0).toLocaleString("id-ID")}
      </p>
    </div>
  );
}

function Legend({ color, label }) {
  return (
    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
      <span className={`h-3 w-3 rounded ${color}`} />
      {label}
    </div>
  );
}

function BottomStat({ label, value }) {
  return (
    <div className="p-4 text-center">
      <p className="text-lg font-black text-slate-800">
        {Number(value || 0).toLocaleString("id-ID")}
      </p>

      <p className="mt-1 text-[11px] font-semibold text-slate-500">
        {label}
      </p>
    </div>
  );
}
