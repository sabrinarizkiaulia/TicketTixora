"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Eye, CheckCircle2, XCircle, CalendarDays, MapPin, Music, RefreshCw, AlertCircle, Clock } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggal, formatStatus } from "@/lib/formatter";

export default function AdminPendingEventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [processing, setProcessing] = useState(null);

  const fetchEvents = async () => {
    setLoading(true);
    setError("");
    try {
      // Ambil semua event (backend otomatis mengembalikan semua event untuk Admin)
      const res = await apiRequest("/concerts/my");
      if (res.success) {
        // Filter HANYA yang PENDING_REVIEW
        const pending = res.data.filter(e => e.status === "PENDING_REVIEW");
        setEvents(pending);
      } else {
        throw new Error(res.message);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleUpdateStatus = async (id, status) => {
    const confirmMsg = status === "PUBLISHED" 
      ? "Yakin ingin menyetujui dan mempublikasikan event ini?" 
      : "Yakin ingin menolak event ini?";
    if (!confirm(confirmMsg)) return;
    
    setProcessing(id);
    try {
      await apiRequest(`/concerts/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      fetchEvents(); // Refresh data
    } catch (err) {
      alert(`Gagal: ${err.message}`);
    } finally {
      setProcessing(null);
    }
  };

  const filteredEvents = events.filter((ev) => {
    return ev.title?.toLowerCase().includes(search.toLowerCase()) || 
           ev.artist?.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#172033]">Persetujuan Event (Pending)</h1>
          <p className="text-sm text-slate-500 mt-1">Review dan setujui event yang diajukan oleh EO sebelum tayang ke publik.</p>
        </div>
        <button onClick={fetchEvents} className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 transition">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {error && <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"><AlertCircle size={18} /> {error}</div>}

      <div className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input type="text" placeholder="Cari nama event atau artis..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#4F8CFF]" />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <div className="col-span-full py-10 text-center text-slate-500">Memuat event pending...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-200">
            <div className="h-16 w-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-lg font-bold text-[#172033]">Semua Beres!</h3>
            <p className="text-slate-500 text-sm mt-1">Tidak ada event yang menunggu persetujuan saat ini.</p>
          </div>
        ) : (
          filteredEvents.map((ev) => (
            <div key={ev.id} className="flex flex-col overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm transition hover:shadow-md">
              <div className="relative aspect-video w-full bg-slate-100">
                {ev.image_url ? (
                  <img src={ev.image_url.startsWith('http') ? ev.image_url : `http://localhost:5000${ev.image_url}`} alt={ev.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-400 bg-slate-50"><Music size={40} className="opacity-20" /></div>
                )}
                <div className="absolute top-3 right-3">
                  <span className="rounded-full px-3 py-1 text-[10px] font-bold uppercase backdrop-blur-md shadow-sm bg-amber-500/90 text-white flex items-center gap-1">
                    <Clock size={12} /> Menunggu Review
                  </span>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-lg font-bold text-[#172033] line-clamp-1">{ev.title}</h3>
                <p className="text-sm font-medium text-[#4F8CFF]">{ev.artist}</p>
                
                <div className="mt-3 space-y-2 flex-1 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500"><CalendarDays size={14} /> {formatTanggal(ev.event_date)} • {ev.event_time}</div>
                  <div className="flex items-center gap-2 text-xs text-slate-500"><MapPin size={14} /> <span className="line-clamp-1">{ev.venue}, {ev.location}</span></div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                  <Link href={`/admin/events/${ev.id}`} className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition">
                    <Eye size={14} /> Detail
                  </Link>
                  <button onClick={() => handleUpdateStatus(ev.id, 'PUBLISHED')} disabled={processing === ev.id} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition">
                    <CheckCircle2 size={14} /> Setujui
                  </button>
                  <button onClick={() => handleUpdateStatus(ev.id, 'CANCELLED')} disabled={processing === ev.id} className="flex items-center justify-center rounded-lg bg-red-100 px-3 py-2 text-red-600 hover:bg-red-200 disabled:opacity-50 transition" title="Tolak Event">
                    <XCircle size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}