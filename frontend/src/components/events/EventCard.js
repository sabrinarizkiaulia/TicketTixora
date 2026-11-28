"use client";

import Link from "next/link";
import { CalendarDays, MapPin, ArrowUpRight, Music2, Tag } from "lucide-react";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=85";

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatDate(date) {
  if (!date) return "-";
  const dateString = typeof date === "string" ? date.slice(0, 10) : "";
  const d = dateString ? new Date(`${dateString}T00:00:00`) : new Date(date);
  if (Number.isNaN(d.getTime())) return "-";

  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function EventCard({ event }) {
  if (!event) return null;

  const id = event.id;
  const title = event.title || event.name || "Konser Musik";
  const artist = event.artist || "Musisi";
  const date = event.event_date || event.date;
  const location = event.location || event.venue || "Indonesia";
  const venue = event.venue || "";
  const price = event.price || 0;
  const genre = event.genre || event.category || "Musik";

  let imageUrl = event.image_url || event.image;
  if (!imageUrl || typeof imageUrl !== "string" || !imageUrl.trim()) {
    imageUrl = FALLBACK_IMAGE;
  } else if (!imageUrl.startsWith("http://") && !imageUrl.startsWith("https://")) {
    imageUrl = `http://localhost:5000/${imageUrl.replace(/^\/+/, "")}`;
  }

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-3xl border border-[#ECE5F8] bg-white shadow-sm hover:border-[#8b5cf6] hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
      {/* POSTER IMAGE */}
      <Link href={`/events/${id}`} className="relative aspect-[16/10] w-full overflow-hidden bg-purple-950">
        <img
          src={imageUrl}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

        {/* GENRE BADGE */}
        <span className="absolute top-3 left-3 rounded-full bg-black/60 backdrop-blur-md px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white border border-white/20">
          {genre}
        </span>

        {/* LOCATION PILL */}
        <span className="absolute bottom-3 left-3 flex items-center gap-1 text-[11px] font-semibold text-white/90 drop-shadow">
          <MapPin size={13} className="text-[#c084fc]" />
          <span className="truncate max-w-[200px]">{location}</span>
        </span>
      </Link>

      {/* CONTENT */}
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold text-[#7c6f96] truncate">{artist}</p>
        <Link href={`/events/${id}`}>
          <h3 className="mt-1 text-base font-extrabold text-[#1e0f38] group-hover:text-[#5b22b2] transition line-clamp-1">
            {title}
          </h3>
        </Link>

        {/* DATE */}
        <div className="mt-3 flex items-center gap-1.5 text-xs text-[#554b66]">
          <CalendarDays size={14} className="text-[#8b5cf6] shrink-0" />
          <span>{formatDate(date)}</span>
          {venue && <span className="text-[#9e94b2]">· {venue}</span>}
        </div>

        {/* PRICE & ACTION */}
        <div className="mt-5 flex items-end justify-between border-t border-[#F2EDFB] pt-4">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8c7eab]">Mulai dari</span>
            <p className="text-base font-black text-[#2e1358]">{formatRupiah(price)}</p>
          </div>

          <Link
            href={`/events/${id}`}
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F4EFFB] text-[#5b22b2] group-hover:bg-[#35166D] group-hover:text-white transition-all shadow-sm"
          >
            <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
    </div>
  );
}
