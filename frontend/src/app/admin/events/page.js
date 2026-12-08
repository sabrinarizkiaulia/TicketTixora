"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Eye, CheckCircle2, XCircle, CalendarDays, MapPin, Music, RefreshCw, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggal, formatStatus } from "@/lib/formatter";

export default function AdminEventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [processing, setProcessing] = useState(null);

  const fetchEvents = async () => {
    setLoading(true);
    setError("");
    try {
      // Endpoint dari concert.routes.js: /concerts/my (Admin mendapatkan semua event)
      const res = await apiRequest("/concerts/my");
      if (res.success) {
        setEvents(res.data);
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
    if (!confirm(`Ubah status event ini menjadi ${status}?`)) return;
    setProcessing(id);
    try {
      await apiRequest(`/concerts/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      fetchEvents();
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessing(null);
    }
  };

  const filteredEvents = events.filter((ev) => {
    const matchSearch = ev.title?.toLowerCase().includes(search.toLowerCase()) || ev.artist?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "ALL" ? true : ev.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#172033]">Manajemen Event</h1>
          <p className="text-sm text-slate-500 mt-1">Review, publish, atau tolak event yang diajukan oleh EO.</p>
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
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-4 text-sm font-medium outline-none focus:border-[#4F8CFF]">
          <option value="ALL">Semua Status</option>
          <option value="PENDING_REVIEW">Menunggu Review</option>
          <option value="PUBLISHED">Published (Tayang)</option>
          <option value="CANCELLED">Dibatalkan / Ditolak</option>
        </select>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {loading && events.length === 0 ? (
          <div className="col-span-full py-10 text-center text-slate-500">Memuat data event...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="col-span-full py-10 text-center text-slate-500">Tidak ada event yang cocok.</div>
        ) : (
          filteredEvents.map((ev) => (
            <div key={ev.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
              <div className="relative aspect-video w-full bg-slate-100">
                {ev.image_url ? (
                  <img src={ev.image_url.startsWith('http') ? ev.image_url : `http://localhost:5000${ev.image_url}`} alt={ev.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-400 bg-slate-50"><Music size={40} className="opacity-20" /></div>
                )}
                <div className="absolute top-3 right-3">
                  <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase backdrop-blur-md shadow-sm ${
                    ev.status === 'PUBLISHED' ? 'bg-emerald-500/90 text-white' :
                    ev.status === 'PENDING_REVIEW' ? 'bg-amber-500/90 text-white' :
                    ev.status === 'CANCELLED' ? 'bg-red-500/90 text-white' : 'bg-slate-500/90 text-white'
                  }`}>
                    {ev.status.replace('_', ' ')}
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
                  {ev.status === 'PENDING_REVIEW' && (
                    <>
                      <button onClick={() => handleUpdateStatus(ev.id, 'PUBLISHED')} disabled={processing === ev.id} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition">
                        <CheckCircle2 size={14} /> Publish
                      </button>
                      <button onClick={() => handleUpdateStatus(ev.id, 'CANCELLED')} disabled={processing === ev.id} className="flex items-center justify-center rounded-lg bg-red-100 px-3 py-2 text-red-600 hover:bg-red-200 disabled:opacity-50 transition" title="Tolak Event">
                        <XCircle size={14} />
                      </button>
                    </>
                  )}
                  {ev.status === 'PUBLISHED' && (
                    <button onClick={() => handleUpdateStatus(ev.id, 'CANCELLED')} disabled={processing === ev.id} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-50 transition">
                      <XCircle size={14} /> Batalkan
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}