"use client";

import { useEffect, useState } from "react";
import { Search, Receipt, AlertCircle, RefreshCw } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggal, formatStatus } from "@/lib/formatters";

export default function AdminTransactionsPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");

  const fetchOrders = async () => {
    setLoading(true);
    setError("");
    try {
      // Endpoint dari admin.routes.js: GET /admin/orders
      const res = await apiRequest("/admin/orders");
      if (res.success) {
        setOrders(res.orders || res.data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = orders.filter((o) => {
    const matchSearch = 
      o.booking_code?.toLowerCase().includes(search.toLowerCase()) || 
      o.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
      o.concert_title?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "SEMUA" ? true : o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#172033]">Transaksi</h1>
          <p className="text-sm text-slate-500 mt-1">Daftar seluruh pembelian tiket oleh Customer.</p>
        </div>
        <button onClick={fetchOrders} className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 transition">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {error && <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"><AlertCircle size={18} /> {error}</div>}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center gap-3 border-b border-slate-100 p-4">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input type="text" placeholder="Cari kode booking, nama, atau event..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-[#4F8CFF]" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full sm:w-auto rounded-xl border border-slate-200 bg-slate-50 py-2 px-4 text-sm outline-none focus:border-[#4F8CFF]">
            <option value="SEMUA">Semua Status</option>
            <option value="PAID">Berhasil (Paid)</option>
            <option value="PENDING">Menunggu (Pending)</option>
            <option value="EXPIRED">Kedaluwarsa</option>
            <option value="CANCELLED">Dibatalkan</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Memuat data transaksi...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-8 text-center text-slate-500">Tidak ada transaksi ditemukan.</div>
          ) : (
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-bold">Kode Booking</th>
                  <th className="px-6 py-4 font-bold">Customer</th>
                  <th className="px-6 py-4 font-bold">Event</th>
                  <th className="px-6 py-4 font-bold">Tanggal</th>
                  <th className="px-6 py-4 font-bold">Total</th>
                  <th className="px-6 py-4 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 font-bold text-[#4F8CFF]">{order.booking_code}</td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[#172033]">{order.customer_name}</p>
                      <p className="text-xs text-slate-500">{order.customer_email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-[#172033] line-clamp-1">{order.concert_title}</p>
                    </td>
                    <td className="px-6 py-4 text-xs">{formatTanggal(order.created_at)}</td>
                    <td className="px-6 py-4 font-bold text-[#172033]">{formatRupiah(order.total_amount)}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        order.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' :
                        order.status === 'PENDING' ? 'bg-amber-100 text-amber-700' :
                        order.status === 'EXPIRED' ? 'bg-slate-100 text-slate-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {formatStatus(order.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}