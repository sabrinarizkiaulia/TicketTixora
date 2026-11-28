"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  CheckCircle2,
  XCircle,
  Loader2,
  Image as ImageIcon,
  AlertCircle,
  Filter,
} from "lucide-react";

export default function VerifikasiPembayaranPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("Semua");

  useEffect(() => {
    // Simulasi fetch data (Hanya ambil yang PENDING / butuh verifikasi)
    setTimeout(() => {
      setLoading(false);
      setPayments([
        { id: 1, booking_code: "TIX-87654321", customer_name: "Siti Aminah", email: "siti@example.com", date: "2026-11-20T10:15:00", amount: 150000, status: "PENDING", method: "Mandiri" },
        { id: 2, booking_code: "TIX-99887766", customer_name: "Joko Anwar", email: "joko@example.com", date: "2026-11-20T11:30:00", amount: 250000, status: "PENDING", method: "BCA" },
        { id: 3, booking_code: "TIX-11223344", customer_name: "Rina Kartika", email: "rina.k@example.com", date: "2026-11-20T13:45:00", amount: 350000, status: "PENDING", method: "BCA" },
        { id: 4, booking_code: "TIX-55667788", customer_name: "Andi Wijaya", email: "andi.w@example.com", date: "2026-11-21T08:20:00", amount: 500000, status: "PENDING", method: "BNI" },
        { id: 5, booking_code: "TIX-22334455", customer_name: "Dewi Lestari", email: "dewi@example.com", date: "2026-11-21T09:10:00", amount: 125000, status: "PENDING", method: "BCA" },
        { id: 6, booking_code: "TIX-66778899", customer_name: "Budi Santoso", email: "budi.s@example.com", date: "2026-11-21T09:30:00", amount: 750000, status: "PENDING", method: "Mandiri" },
        { id: 7, booking_code: "TIX-33445566", customer_name: "Eko Prasetyo", email: "eko.p@example.com", date: "2026-11-21T10:05:00", amount: 800000, status: "PENDING", method: "BNI" },
        { id: 8, booking_code: "TIX-77889900", customer_name: "Fitri Handayani", email: "fitri@example.com", date: "2026-11-21T10:45:00", amount: 450000, status: "PENDING", method: "BCA" },
      ]);
    }, 800);
  }, []);

  const formatRupiah = (value) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const handleApprove = (id) => {
    if(confirm("Apakah Anda yakin ingin menyetujui pembayaran ini?")) {
      alert(`Pembayaran ID ${id} berhasil diverifikasi (Lunas).`);
      // Di sini kamu panggil API untuk update status ke PAID
      setPayments(payments.filter(p => p.id !== id)); // Hapus dari list setelah di-ACC
    }
  };

  const handleReject = (id) => {
    if(confirm("Apakah Anda yakin ingin menolak pembayaran ini? Pembeli harus mengunggah ulang bukti.")) {
      alert(`Pembayaran ID ${id} ditolak.`);
      // Di sini kamu panggil API untuk update status ke FAILED
      setPayments(payments.filter(p => p.id !== id));
    }
  };

  // Filter berdasarkan Pencarian dan Tombol Filter Bank
  const filteredPayments = payments.filter((p) => {
    const matchSearch = p.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        p.booking_code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchFilter = activeFilter === "Semua" ? true : p.method === activeFilter;
    return matchSearch && matchFilter;
  });

  const uniqueMethods = ["Semua", ...new Set(payments.map(p => p.method))];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pt-2 pb-12">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-amber-50/60 p-6 rounded-2xl border border-amber-200/60 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <AlertCircle className="text-amber-500" /> Verifikasi Pembayaran
          </h1>
          <p className="mt-1 text-sm text-slate-600 font-medium">Daftar transaksi transfer manual yang menunggu persetujuan Anda.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          {/* Filter Bank */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-xl p-1 shadow-sm overflow-x-auto w-full sm:w-auto">
            <Filter size={14} className="text-slate-400 ml-2 shrink-0" />
            {uniqueMethods.map(method => (
               <button 
                  key={method}
                  onClick={() => setActiveFilter(method)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${activeFilter === method ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
               >
                 {method}
               </button>
            ))}
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Cari nama / kode booking..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* INFO TOTAL */}
      <div className="flex items-center justify-between text-sm px-1">
         <p className="text-slate-500 font-medium">Menampilkan <span className="font-bold text-slate-800">{filteredPayments.length}</span> transaksi pending</p>
      </div>

      {/* LIST CARD VERIFIKASI */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-20 text-slate-500 bg-white rounded-2xl border border-slate-200">
            <Loader2 className="animate-spin mx-auto text-amber-500 mb-3" size={32} />
            <p className="font-medium">Memuat antrean verifikasi...</p>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 border-dashed">
            <CheckCircle2 size={56} className="mx-auto text-emerald-400 mb-4" />
            <h3 className="text-xl font-bold text-slate-800">Semua Beres!</h3>
            <p className="text-slate-500 mt-1">Tidak ada pembayaran yang menunggu verifikasi saat ini.</p>
          </div>
        ) : (
          filteredPayments.map((payment) => (
            <div key={payment.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row items-center justify-between gap-4">
              
              {/* Info Kiri */}
              <div className="flex-1 w-full grid grid-cols-2 md:grid-cols-4 gap-4 items-center">
                <div className="col-span-2 md:col-span-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Kode Booking</p>
                  <p className="font-bold text-slate-800 text-sm">{payment.booking_code}</p>
                </div>
                <div className="col-span-2 md:col-span-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Pembeli</p>
                  <p className="font-bold text-slate-800 text-sm truncate">{payment.customer_name}</p>
                  <p className="text-xs text-slate-500 truncate">{payment.email}</p>
                </div>
                <div className="col-span-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Waktu Transfer</p>
                  <p className="font-semibold text-slate-700 text-sm">{formatDate(payment.date)}</p>
                  <span className="inline-block mt-1 text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">{payment.method}</span>
                </div>
                <div className="col-span-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total Transfer</p>
                  <p className="font-black text-lg text-[#C4A46C]">{formatRupiah(payment.amount)}</p>
                </div>
              </div>

              {/* Tombol Aksi Kanan */}
              <div className="flex items-center gap-2 w-full md:w-auto mt-4 md:mt-0 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-slate-100 md:pl-5">
                <button 
                  onClick={() => alert('Tampilkan modal bukti transfer')}
                  className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 hover:text-[#C4A46C] transition-colors"
                >
                  <ImageIcon size={16} /> Bukti
                </button>
                <button 
                  onClick={() => handleReject(payment.id)}
                  className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-100 transition-colors"
                >
                  <XCircle size={16} /> Tolak
                </button>
                <button 
                  onClick={() => handleApprove(payment.id)}
                  className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 transition-colors shadow-sm shadow-emerald-600/20"
                >
                  <CheckCircle2 size={16} /> Setujui
                </button>
              </div>

            </div>
          ))
        )}
      </div>
    </div>
  );
}