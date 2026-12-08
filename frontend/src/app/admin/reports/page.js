"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  Music2,
  Search,
  RefreshCw,
  FileText,
  AlertCircle,
  LoaderCircle,
  ChevronRight,
  Activity,
  Ticket,
  ShieldCheck,
  BarChart3,
  Filter,
  CheckCircle2,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { formatTanggal } from "@/lib/formatter";

// KOMPONEN STAT CARD KHUSUS LAPORAN (LEBIH SIMPEL)
const ReportCard = ({ title, value, desc, icon: Icon, color, bg }) => (
  <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-slate-300 transition-colors">
    <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${bg} ${color}`}>
      <Icon size={24} />
    </div>
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{title}</p>
      <h3 className="text-2xl font-black text-slate-900">{value}</h3>
      <p className="text-xs text-slate-500">{desc}</p>
    </div>
  </div>
);

export default function AdminReportsPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [dashboardData, setDashboardData] = useState(null);
  const [ticketsData, setTicketsData] = useState([]);
  const [usersData, setUsersData] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [concertsData, setConcertsData] = useState([]);
  const [search, setSearch] = useState("");

  const fetchReports = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true); else setLoading(true);
      setError("");

      const [resDash, resTix, resUsers, resLogs, resEvents] = await Promise.all([
        apiRequest("/admin/dashboard", { method: "GET" }),
        apiRequest("/admin/tickets", { method: "GET" }),
        apiRequest("/admin/customer", { method: "GET" }),
        apiRequest("/admin/audit-logs", { method: "GET" }),
        apiRequest("/admin/events", { method: "GET" }).catch(() => ({ data: [] }))
      ]);

      setDashboardData(resDash.statistics || {});
      setTicketsData(resTix.data || resTix.tickets || []);
      setUsersData(resUsers.data || resUsers.users || []);
      setAuditLogs(resLogs.data || []);
      setConcertsData(resEvents.data || resDash.recentConcerts || []);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  // GRAFIK JUMLAH TIKET (BUKAN UANG)
  const chartData = useMemo(() => {
    const counts = {};
    ticketsData.forEach(t => {
      const title = t.concert_title || "Konser";
      counts[title] = (counts[title] || 0) + 1;
    });
    const sorted = Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 7);
    return { data: sorted, max: Math.max(...sorted.map(s => s.count), 1) };
  }, [ticketsData]);

  const filteredLogs = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return auditLogs;
    return auditLogs.filter(log => (log.admin_name || "").toLowerCase().includes(keyword) || (log.action || "").toLowerCase().includes(keyword));
  }, [auditLogs, search]);

  const handleExportPDF = () => window.print();

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-6 sm:px-6 lg:px-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-[1500px] space-y-6 pb-10">
        
        {/* HEADER LAPORAN */}
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center print:hidden">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
              <span>Manajemen</span> <ChevronRight size={12} /> <span className="text-slate-400">Laporan</span>
            </div>
            <h1 className="text-3xl font-black text-slate-900">Laporan Operasional</h1>
            <p className="mt-1 text-sm text-slate-500">Data aktivitas, event, dan pengguna platform.</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleExportPDF} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700">
              <FileText size={16} /> Cetak Laporan
            </button>
            <button onClick={() => fetchReports(true)} className="flex items-center justify-center rounded-xl bg-slate-900 p-2.5 text-white hover:bg-slate-800">
              <RefreshCw size={18} className={refreshing ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {/* KARTU LAPORAN (HORIZONTAL) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ReportCard title="Total Pengguna" value={dashboardData?.totalUsers || 0} desc="Akun terdaftar" icon={Users} color="text-blue-600" bg="bg-blue-50" />
          <ReportCard title="Total Event" value={dashboardData?.totalConcerts || concertsData.length} desc="Konser dibuat" icon={Music2} color="text-amber-600" bg="bg-amber-50" />
          <ReportCard title="Tiket Terbit" value={ticketsData.length} desc="E-Tiket digital" icon={Ticket} color="text-indigo-600" bg="bg-indigo-50" />
          <ReportCard title="Scan Masuk" value={ticketsData.filter(t => ["USED", "CHECKED_IN"].includes(String(t.status).toUpperCase())).length} desc="Penonton hadir" icon={ShieldCheck} color="text-emerald-600" bg="bg-emerald-50" />
        </div>

        {/* GRAFIK JUMLAH TIKET */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><BarChart3 size={20} /></div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Tiket Terbit per Konser</h2>
              <p className="text-sm text-slate-500">7 event dengan tiket terbanyak</p>
            </div>
          </div>
          <div className="flex h-56 items-end justify-between gap-2 border-b-2 border-slate-100 pb-2">
            {chartData.data.length === 0 ? (
              <div className="flex w-full h-full items-center justify-center text-slate-500">Belum ada data.</div>
            ) : chartData.data.map((item, idx) => (
              <div key={idx} className="group relative flex flex-1 flex-col items-center justify-end gap-2">
                <div className="absolute -top-6 hidden whitespace-nowrap rounded bg-indigo-600 px-2 py-1 text-xs text-white group-hover:block z-10">{item.count} Tiket</div>
                <div className="w-full max-w-[40px] rounded-t-lg bg-indigo-500 transition-all hover:bg-indigo-700" style={{ height: `${Math.max((item.count / chartData.max) * 180, 4)}px` }}></div>
                <p className="text-[10px] font-bold text-slate-600 truncate w-16 text-center" title={item.name}>{item.name}</p>
              </div>
            ))}
          </div>
        </div>

        {/* TABEL EVENT & PENGGUNA */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h2 className="text-lg font-bold text-slate-900">Daftar Event</h2>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-5 py-4 font-bold">Nama Event</th><th className="px-5 py-4 font-bold">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {concertsData.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-bold text-slate-800">{c.title}</td>
                    <td className="px-5 py-4"><span className={`px-2 py-1 rounded-full text-[10px] font-bold ${c.status === 'PUBLISHED' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>{c.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h2 className="text-lg font-bold text-slate-900">Pengguna Baru</h2>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-5 py-4 font-bold">Nama</th><th className="px-5 py-4 font-bold">Tgl Daftar</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersData.slice(0, 10).map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-bold text-slate-800">{u.name}</td>
                    <td className="px-5 py-4 text-slate-500 text-xs">{formatTanggal(u.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* AUDIT LOG */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Jejak Audit</h2>
              <p className="text-sm text-slate-500">Aktivitas pengelolaan sistem</p>
            </div>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari aksi..." className="rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-400" />
            </div>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="px-5 py-4 font-bold">Admin</th><th className="px-5 py-4 font-bold">Aksi</th><th className="px-5 py-4 font-bold">Waktu</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 font-bold text-slate-800">{log.admin_name}</td>
                  <td className="px-5 py-4"><span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700"><Activity size={12}/> {log.action}</span></td>
                  <td className="px-5 py-4 text-slate-500 text-xs">{formatTanggal(log.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}