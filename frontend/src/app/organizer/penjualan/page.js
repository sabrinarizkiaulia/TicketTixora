"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Eye,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  Calendar,
  User,
  Ticket,
} from "lucide-react";

export default function SemuaPesananPage() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("Semua");

  useEffect(() => {
    // Simulasi fetch data
    setTimeout(() => {
      setLoading(false);
      setOrders([
        { id: 1, booking_code: "TIX-1795139721137-3F0230", customer_name: "binaa auliaa", event_name: "K-WAVE FESTIVAL 2026", date: "2026-11-20T08:55:00", amount: 800000, status: "PAID" },
        { id: 2, booking_code: "TIX-1795111011588-9FE0AF", customer_name: "binaa auliaa", event_name: "ELECTRIC NIGHT 2026", date: "2026-11-20T00:56:00", amount: 1100000, status: "PAID" },
        { id: 3, booking_code: "TIX-1795110583301-EB3A0A", customer_name: "binaa auliaa", event_name: "ELECTRIC NIGHT 2026", date: "2026-11-20T00:49:00", amount: 650000, status: "PENDING" },
        { id: 4, booking_code: "TIX-1795088501446-7512D7", customer_name: "binaa auliaa", event_name: "JAZZ UNDER THE STARS 2026", date: "2026-11-19T18:41:00", amount: 135000, status: "PAID" },
      ]);
    }, 500);
  }, []);

  const formatRupiah = (value) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const filteredOrders = orders.filter((o) => {
    const matchSearch = o.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) || o.booking_code.toLowerCase().includes(searchTerm.toLowerCase()) || o.event_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchTab = activeTab === "Semua" ? true : 
                     activeTab === "Lunas" ? o.status === "PAID" :
                     activeTab === "Pending" ? o.status === "PENDING" : 
                     activeTab === "Batal" ? o.status === "FAILED" : true;
    return matchSearch && matchTab;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 pt-2 pb-12">
      {/* HEADER & REFRESH */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Daftar Pesanan</h1>
          <p className="mt-1 text-sm text-slate-500">Pantau semua transaksi pembelian tiket untuk event Anda.</p>
        </div>
        <button className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-colors">
          <RefreshCw size={16} /> Refresh Data
        </button>
      </div>

      {/* KARTU TABEL */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        
        {/* HEADER TABEL (Search & Tabs) */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row gap-4 justify-between items-center bg-white">
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Ticket size={20} className="text-[#C4A46C]" /> Semua Pesanan
          </div>
          
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Cari nama pembeli, event, atau kode..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-300 py-2 pl-10 pr-4 text-sm outline-none focus:border-[#C4A46C] focus:ring-1 focus:ring-[#C4A46C] transition-all bg-slate-50/50"
            />
          </div>
        </div>

        {/* TAB FILTER STATUS */}
        <div className="px-5 py-3 border-b border-slate-100 flex gap-2 bg-white">
          {["Semua", "Pending", "Lunas", "Batal"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                activeTab === tab 
                  ? "bg-[#1A0F21] text-white" 
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* TABEL DATA */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">Waktu Pesan</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">Kode Booking</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">Pembeli</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">Event</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">Total</th>
                <th className="px-6 py-4 font-semibold whitespace-nowrap">Status</th>
                <th className="px-6 py-4 font-semibold text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    <Loader2 className="animate-spin mx-auto text-[#C4A46C] mb-2" size={24} />
                    Memuat data...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    Tidak ada pesanan ditemukan.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-slate-400" /> {formatDate(order.date)}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-800 whitespace-nowrap">{order.booking_code}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-slate-700">
                        <User size={14} className="text-slate-400" /> {order.customer_name}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-medium whitespace-nowrap">{order.event_name}</td>
                    <td className="px-6 py-4 font-bold text-slate-800 whitespace-nowrap">{formatRupiah(order.amount)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {order.status === "PAID" && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                          <CheckCircle2 size={12} /> LUNAS
                        </span>
                      )}
                      {order.status === "PENDING" && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 ring-1 ring-inset ring-amber-600/20">
                          <Clock size={12} /> PENDING
                        </span>
                      )}
                      {order.status === "FAILED" && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 ring-1 ring-inset ring-red-600/20">
                          <XCircle size={12} /> BATAL
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      {/* TOMBOL AKSI: Mengarah ke Detail Invoice */}
                      <Link 
                        href={`/organizer/penjualan/pembayaran/${order.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#C4A46C] transition-colors"
                      >
                        <Eye size={14} /> Detail
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}