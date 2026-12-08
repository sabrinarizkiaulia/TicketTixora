
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Ticket,
  ShoppingBag,
  Heart,
  ArrowUpRight,
  Sparkles,
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  MapPin,
  CalendarDays,
} from "lucide-react";
import { customerApi } from "@/lib/api";

export default function CustomerDashboard() {
  const [user, setUser] = useState(null);

  const [statistics, setStatistics] = useState({
    totalOrders: 0,
    activeTickets: 0,
    totalFavorites: 0,
  });

  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [upcomingConcerts, setUpcomingConcerts] = useState([]);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const [dashboardResult, profileResult] = await Promise.all([
          customerApi.getDashboard(),
          customerApi.getMe(),
        ]);

        // Backend dashboard mengirim statistics dan recentOrders
        const dashboardData = dashboardResult?.data || dashboardResult;
        const stats =
          dashboardResult?.statistics ||
          dashboardData?.statistics ||
          {};

        // Profil diambil dari endpoint auth/me
        const profileData =
          profileResult?.data || profileResult;

        const profile =
          profileData?.user ||
          profileResult?.user ||
          profileData;

        setUser(profile);

        setStatistics({
          totalOrders: Number(
            stats.totalOrders ??
              stats.total_orders ??
              0
          ),
          activeTickets: Number(
            stats.activeTickets ??
              stats.active_tickets ??
              0
          ),
          totalFavorites: Number(
            stats.totalFavorites ??
              stats.total_favorites ??
              0
          ),
        });

        setRecentOrders(
          dashboardResult?.recentOrders ||
            dashboardResult?.recent_orders ||
            dashboardData?.recentOrders ||
            dashboardData?.recent_orders ||
            []
        );
      } catch (err) {
        console.error("Gagal memuat dashboard customer:", err);

        // Fallback profil yang tersimpan saat login
        try {
          const storedUser = localStorage.getItem("user");

          if (storedUser) {
            setUser(JSON.parse(storedUser));
          }
        } catch (storageError) {
          console.error("Gagal membaca user:", storageError);
        }
      } finally {
        setLoading(false);
      }
    }

    function fetchConcerts() {
      // Data dummy tetap dipertahankan agar tampilan tidak berubah
      setUpcomingConcerts([
        {
          id: 1,
          title: "Electric Night 2026",
          artist: "Various Artists",
          venue: "ICE BSD",
          date: "14 Nov 2026",
          price: 350000,
          image:
            "https://images.unsplash.com/photo-1540039155732-684736882866?q=80&w=600&auto=format&fit=crop",
        },
        {
          id: 2,
          title: "Festival Senja",
          artist: "Indie Vibes",
          venue: "Community Park",
          date: "5 Des 2026",
          price: 175000,
          image:
            "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=600&auto=format&fit=crop",
        },
        {
          id: 3,
          title: "Rock Retrospective",
          artist: "The Legends",
          venue: "GBK Stadium",
          date: "20 Jan 2027",
          price: 500000,
          image:
            "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?q=80&w=600&auto=format&fit=crop",
        },
        {
          id: 4,
          title: "Jazz Under The Stars",
          artist: "Smooth Jazz",
          venue: "Rooftop Senayan",
          date: "12 Feb 2027",
          price: 250000,
          image:
            "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=600&auto=format&fit=crop",
        },
        {
          id: 5,
          title: "EDM Festival",
          artist: "DJ Top Global",
          venue: "JIExpo",
          date: "10 Mar 2027",
          price: 650000,
          image:
            "https://images.unsplash.com/photo-1470229722913-7c090b33230a?q=80&w=600&auto=format&fit=crop",
        },
        {
          id: 6,
          title: "Symphony of The Night",
          artist: "The Philharmonic Orchestra",
          venue: "Jakarta Convention Center",
          date: "25 Mei 2027",
          price: 850000,
          image:
            "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?q=80&w=600&auto=format&fit=crop",
        },
      ]);
    }

    fetchDashboard();
    fetchConcerts();
  }, []);

  const summaryMenus = [
    {
      title: "Tiket Saya",
      value: statistics.activeTickets,
      href: "/customer/tickets",
      icon: Ticket,
      gradient: "from-[#2E1A47] to-[#1E112B]",
      iconBg: "bg-[#7541A6]",
      textColor: "text-white",
      border: "border-[#7541A6]/30",
    },
    {
      title: "Total Pesanan",
      value: statistics.totalOrders,
      href: "/customer/orders",
      icon: ShoppingBag,
      gradient: "from-[#1E293B] to-[#0F172A]",
      iconBg: "bg-[#3B82F6]",
      textColor: "text-white",
      border: "border-[#3B82F6]/30",
    },
    {
      title: "Konser Favorit",
      value: statistics.totalFavorites,
      href: "/customer/favorites",
      icon: Heart,
      gradient: "from-[#4C0519] to-[#2A0410]",
      iconBg: "bg-[#E11D48]",
      textColor: "text-white",
      border: "border-[#E11D48]/30",
    },
  ];

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));

  const firstName =
    user?.name?.split(" ")[0] || "Sobat Tixora";

  return (
    <div className="mx-auto max-w-[1400px] space-y-12 pb-10">

      {/* 1. BANNER BESAR */}
      <section className="relative overflow-hidden rounded-[2rem] shadow-2xl min-h-[420px] flex items-center group">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 group-hover:scale-105"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=2000&auto=format&fit=crop')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F0518] via-[#0F0518]/90 to-transparent" />

        <div className="relative z-10 p-8 sm:p-12 md:p-16 lg:p-20 max-w-2xl lg:max-w-3xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-bold tracking-widest text-white backdrop-blur-md shadow-lg">
            <Sparkles size={16} className="text-[#E9D5FF]" />
            WELCOME BACK
          </div>

          <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-7xl leading-[1.1] drop-shadow-2xl">
            Halo, <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#E9D5FF] via-[#C4A46C] to-[#F0ABFC]">
              {loading ? "..." : firstName}
            </span>
            !
          </h1>

          <p className="mt-4 text-slate-300 text-lg max-w-lg leading-relaxed">
            Siap untuk konser selanjutnya? Temukan pengalaman tak
            terlupakan dan amankan tiketmu sekarang.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/customer/events"
              className="group/btn inline-flex items-center gap-2 rounded-xl bg-[#7541A6] px-8 py-4 text-sm font-bold text-white shadow-[0_0_20px_rgba(117,65,166,0.4)] transition-all hover:scale-105 hover:bg-[#5A2D80]"
            >
              Cari Tiket Konser
              <ArrowRight
                size={18}
                className="transition-transform group-hover/btn:translate-x-1"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. KARTU RINGKASAN */}
      <section>
        <div className="mb-6 flex items-center gap-3">
          <div className="h-8 w-1.5 rounded-full bg-[#7541A6]" />
          <h2 className="text-2xl font-black text-[#1A1F2E] tracking-tight">
            Ringkasan Aktivitas
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {summaryMenus.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className={`group relative overflow-hidden rounded-3xl border ${item.border} bg-gradient-to-br ${item.gradient} p-7 shadow-xl transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl`}
            >
              <div
                className={`absolute -right-10 -top-10 h-40 w-40 rounded-full ${item.iconBg} opacity-20 blur-3xl transition-all duration-500 group-hover:opacity-40`}
              />

              <div className="relative z-10 flex items-start justify-between">
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl ${item.iconBg} text-white shadow-lg group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300`}
                >
                  <item.icon size={28} />
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-md transition-colors group-hover:bg-white/20">
                  <ArrowUpRight size={20} className="text-white" />
                </div>
              </div>

              <div className="relative z-10 mt-8">
                <p className="text-sm font-bold uppercase tracking-widest text-slate-300">
                  {item.title}
                </p>

                <h3 className="mt-2 text-5xl font-black text-white">
                  {loading ? (
                    <span className="inline-block h-10 w-20 animate-pulse rounded-lg bg-white/20" />
                  ) : (
                    item.value
                  )}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. EVENT POPULER */}
      <section>
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-1.5 rounded-full bg-[#7541A6]" />
            <h2 className="text-2xl font-black text-[#1A1F2E] tracking-tight">
              Event Populer
            </h2>
          </div>

          <Link
            href="/customer/events"
            className="flex items-center gap-2 text-sm font-bold text-[#7541A6] hover:text-[#5A2D80] transition-colors bg-[#7541A6]/10 px-4 py-2 rounded-xl"
          >
            Lihat Semua <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {upcomingConcerts.map((concert) => (
            <div
              key={concert.id}
              className="group relative overflow-hidden rounded-3xl bg-white shadow-lg border border-slate-100 transition-all hover:-translate-y-2 hover:shadow-2xl hover:border-[#7541A6]/30"
            >
              <div className="relative h-52 w-full overflow-hidden">
                <img
                  src={concert.image}
                  alt={concert.title}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />

                <div className="absolute top-4 right-4 rounded-full bg-black/60 backdrop-blur-md px-3 py-1 text-xs font-bold text-white flex items-center gap-1">
                  <CalendarDays size={14} />
                  {concert.date}
                </div>
              </div>

              <div className="p-6">
                <p className="text-xs font-bold text-[#7541A6] uppercase tracking-wider mb-1">
                  {concert.artist}
                </p>

                <h3 className="text-xl font-black text-[#1A1F2E] mb-2 truncate">
                  {concert.title}
                </h3>

                <div className="flex items-center gap-1 text-sm text-slate-500 mb-4">
                  <MapPin size={14} />
                  {concert.venue}
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400">
                      Mulai dari
                    </p>

                    <p className="text-lg font-black text-[#1A1F2E]">
                      {formatCurrency(concert.price)}
                    </p>
                  </div>

                  <Link
                    href={`/customer/events/${concert.id}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#7541A6] text-white transition-transform group-hover:scale-110 group-hover:bg-[#5A2D80]"
                  >
                    <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. TRANSAKSI TERBARU */}
      <section>
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-1.5 rounded-full bg-[#7541A6]" />
            <h2 className="text-2xl font-black text-[#1A1F2E] tracking-tight">
              Transaksi Terakhir
            </h2>
          </div>

          <Link
            href="/customer/orders"
            className="hidden sm:flex items-center gap-2 text-sm font-bold text-[#7541A6] hover:text-[#5A2D80] transition-colors bg-[#7541A6]/10 px-4 py-2 rounded-xl"
          >
            Lihat Semua <ArrowRight size={16} />
          </Link>
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-8 py-5 font-bold">Kode Booking</th>
                  <th className="px-8 py-5 font-bold">Nama Event</th>
                  <th className="px-8 py-5 font-bold">Total</th>
                  <th className="px-8 py-5 font-bold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {recentOrders.length > 0 ? (
                  recentOrders.map((trx) => (
                    <tr
                      key={trx.id}
                      className="transition-colors hover:bg-slate-50/80 group"
                    >
                      <td className="px-8 py-5 font-bold text-[#1A1F2E] group-hover:text-[#7541A6] transition-colors">
                        {trx.booking_code}
                      </td>

                      <td className="px-8 py-5 font-semibold text-[#1A1F2E]">
                        {trx.concert_title}
                      </td>

                      <td className="px-8 py-5 font-bold text-[#7541A6]">
                        {formatCurrency(trx.total_amount)}
                      </td>

                      <td className="px-8 py-5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11px] font-bold shadow-sm ${
                            trx.status === "PAID"
                              ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                              : trx.status === "PENDING"
                              ? "bg-amber-100 text-amber-700 border border-amber-200"
                              : "bg-red-100 text-red-700 border border-red-200"
                          }`}
                        >
                          {trx.status === "PAID" ? (
                            <CheckCircle2 size={14} />
                          ) : trx.status === "PENDING" ? (
                            <Clock size={14} />
                          ) : (
                            <XCircle size={14} />
                          )}

                          {trx.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="4"
                      className="px-8 py-12 text-center text-slate-400"
                    >
                      <div className="flex flex-col items-center justify-center gap-3">
                        <ShoppingBag size={40} className="text-slate-300" />
                        <p className="font-medium">
                          Belum ada transaksi terbaru.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
