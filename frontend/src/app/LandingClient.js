// src/app/LandingClient.js
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Playfair_Display, Lobster_Two } from "next/font/google";
import {
  Search, Music, Mic, Zap, Calendar, MapPin, ShieldCheck, 
  Wallet, Headphones, ArrowRight, Ticket, CheckCircle2, 
  Star, Users, Sparkles, TrendingUp, Lock, Mail,
  Building2, UserPlus, LogIn, Compass, Info,
  SlidersHorizontal, ChevronDown, Phone
} from "lucide-react";

// Inisialisasi Font Elegan
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800", "900"],
  style: ["normal", "italic"],
});

// Font Script Tebal & Dramatis
const lobster = Lobster_Two({
  subsets: ["latin"],
  weight: ["700"],
  style: ["italic"],
});

// ============ FORMAT HELPERS ============
const formatRupiah = (value) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
};

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const getGenreIcon = (genre) => {
  const g = genre.toLowerCase();
  if (g.includes("jazz")) return Music;
  if (g.includes("pop") || g.includes("k-pop")) return Music;
  if (g.includes("rock") || g.includes("metal")) return Mic;
  if (g.includes("edm") || g.includes("electronic")) return Zap;
  if (g.includes("festival")) return Sparkles;
  if (g.includes("r&b") || g.includes("alternative")) return Headphones;
  return Music;
};

export default function LandingClient({ events = [], genres = [] }) {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [hoveredEvent, setHoveredEvent] = useState(null);
  
  // State untuk navigasi halaman
  const [activePage, setActivePage] = useState("beranda");
  
  const heroRef = useRef(null);

  useEffect(() => {
    const handleMouse = (e) => {
      if (!heroRef.current) return;
      const rect = heroRef.current.getBoundingClientRect();
      setMouse({
        x: ((e.clientX - rect.left) / rect.width - 0.5) * 20,
        y: ((e.clientY - rect.top) / rect.height - 0.5) * 20,
      });
    };
    window.addEventListener("mousemove", handleMouse);
    return () => window.removeEventListener("mousemove", handleMouse);
  }, []);

  const featured = events.length > 0 ? events[0] : null;

  const features = [
    { title: "Pembayaran Aman & Terenkripsi", desc: "Semua transaksi dilindungi SSL 256-bit dan diproses lewat gateway resmi. Dana aman sampai tiket terbit.", icon: ShieldCheck, gradient: "from-emerald-500 to-teal-500", badge: "SSL 256-bit" },
    { title: "E-Ticket Instan via Email", desc: "Pembayaran sukses? Tiket berisi QR code langsung dikirim ke email dalam hitungan detik — tanpa cetak.", icon: Zap, gradient: "from-amber-500 to-orange-500", badge: "< 30 detik" },
    { title: "Harga Resmi, Tanpa Markup", desc: "Harga yang kamu lihat adalah harga asli. Tidak ada biaya tersembunyi, tidak ada markup di checkout.", icon: Wallet, gradient: "from-purple-600 to-fuchsia-500", badge: "0% Markup" },
    { title: "Dukungan 24/7 Siap Bantu", desc: "Tim support aktif 24 jam. Kendala pembayaran, tiket gak masuk, atau refund? Kami siap bantu.", icon: Headphones, gradient: "from-blue-600 to-cyan-500", badge: "24/7 Online" },
  ];

  const testimonials = [
    { name: "Rizky Pratama", role: "Penonton Konser, Jakarta", text: "Beli tiket festival cuma butuh dua menit. QR code langsung masuk email, gak perlu antre di loket lagi. Smooth banget!", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=200&auto=format&fit=crop&crop=faces", rating: 5, highlight: "Smooth banget!" },
    { name: "Anisa Rahmawati", role: "Mahasiswi, Depok", text: "Harga tiket seminar jelas dari awal. Sangat membantu, terutama buat mahasiswa yang budget-nya terbatas.", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop&crop=faces", rating: 5, highlight: "Harga transparan" },
    { name: "Dimas Saputra", role: "Penyelenggara Komunitas", text: "Penjualan tiket komunitas kami naik dua kali lipat sejak pakai TicketTixora. Dashboard-nya gampang dipakai.", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop&crop=faces", rating: 5, highlight: "Naik 2x lipat" },
  ];

  return (
    <>
      <style jsx global>{`
        @keyframes float-slow { 0%, 100% { transform: translateY(0px) rotate(0deg); } 50% { transform: translateY(-14px) rotate(3deg); } }
        @keyframes float-slower { 0%, 100% { transform: translateY(0px) rotate(0deg); } 50% { transform: translateY(18px) rotate(-4deg); } }
        @keyframes wiggle { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
        @keyframes wiggle-slow { 0%, 100% { transform: rotate(-1.5deg); } 50% { transform: rotate(1.5deg); } }
        @keyframes pop-in { 0% { opacity: 0; transform: translateY(24px) scale(0.96); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes gradient-move { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
        .animate-float-slow { animation: float-slow 7s ease-in-out infinite; }
        .animate-float-slower { animation: float-slower 9s ease-in-out infinite; }
        .animate-wiggle { animation: wiggle 2.4s ease-in-out infinite; }
        .animate-wiggle-slow { animation: wiggle-slow 4s ease-in-out infinite; }
        .animate-pop-in { animation: pop-in 0.7s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .gradient-animated { background-size: 200% 200%; animation: gradient-move 6s ease infinite; }
        .section-reveal { opacity: 0; transform: translateY(30px); transition: opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1), transform 0.7s cubic-bezier(0.16, 1, 0.3, 1); }
        .section-reveal.is-visible { opacity: 1; transform: translateY(0); }
      `}</style>

      {/* NAVBAR */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-32 flex items-center justify-between">
          
          {/* LOGO & NAMA TICKETTIXORA */}
          <div
            className="flex items-center cursor-pointer group"
            onClick={() => setActivePage("beranda")}
          >
            {/* Logo Diperbesar */}
            <div className="relative w-[110px] h-[110px] md:w-[120px] md:h-[120px] flex-shrink-0 transition-transform duration-300 group-hover:scale-105">
              <img
                src="/logo.png"
                alt="TicketTixora Logo"
                className="w-full h-full object-contain drop-shadow-sm"
                style={{ transform: "rotate(-8deg)" }}
              />
            </div>

            {/* Nama Brand - Ditarik Mendekat ke Logo */}
            <span
              className={`${lobster.className} -ml-4 md:-ml-6 text-[32px] md:text-[40px] lg:text-[44px] leading-none tracking-normal bg-gradient-to-r from-[#713b99] via-[#a044a8] to-[#d68a43] bg-clip-text text-transparent whitespace-nowrap`}
            >
              TicketTixora
            </span>
          </div>

          {/* Menu Navigasi (Kapsul) */}
          <nav className="hidden md:flex items-center bg-[#1a0b2e] rounded-full p-1.5 shadow-inner">
            {[
              { id: "beranda", label: "Beranda" },
              { id: "jelajah", label: "Jelajah" },
              { id: "tentang", label: "Tentang" },
              { id: "hubungi", label: "Hubungi Kami" }
            ].map((menu) => (
              <button
                key={menu.id}
                onClick={() => setActivePage(menu.id)}
                className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all duration-300 ${
                  activePage === menu.id
                    ? "bg-purple-600 text-white shadow-md"
                    : "text-purple-200 hover:text-white hover:bg-purple-900"
                }`}
              >
                {menu.label}
              </button>
            ))}
          </nav>

          {/* Tombol Kanan */}
          <div className="flex items-center gap-3">
            <Link 
              href="/login" 
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-purple-700 hover:text-purple-900 transition"
            >
              Masuk
            </Link>
            <Link 
              href="/register" 
              className="inline-flex items-center justify-center px-6 py-2.5 text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-full transition shadow-md hover:shadow-lg"
            >
              Daftar
            </Link>
          </div>
        </div>
      </header>

      {/* ================= HALAMAN: BERANDA ================= */}
      {activePage === "beranda" && (
        <div className="animate-pop-in bg-[#faf8fe] min-h-screen">
          {/* HERO SECTION */}
          <section ref={heroRef} className="relative overflow-hidden border-b border-purple-100 bg-gradient-to-br from-[#faf8fe] via-purple-50 to-pink-50">
            <div className="absolute -top-24 -left-24 w-96 h-96 bg-purple-300/40 rounded-full blur-3xl animate-float-slow" style={{ transform: `translate(${mouse.x}px, ${mouse.y}px)` }} />
            <div className="absolute -bottom-32 -right-24 w-[28rem] h-[28rem] bg-pink-300/40 rounded-full blur-3xl animate-float-slower" style={{ transform: `translate(${-mouse.x}px, ${-mouse.y}px)` }} />
            <div className="absolute top-1/3 left-1/2 w-72 h-72 bg-indigo-300/30 rounded-full blur-3xl" />

            <div className="relative max-w-7xl mx-auto px-4 py-16 md:py-24 grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-5">
                  Temukan event favoritmu,{" "}
                  <span className="relative inline-block">
                    <span className="bg-gradient-to-r from-purple-700 via-fuchsia-600 to-pink-600 bg-clip-text text-transparent gradient-animated">tanpa antre.</span>
                    <svg className="absolute -bottom-2 left-0 w-full" height="12" viewBox="0 0 200 12" fill="none" preserveAspectRatio="none">
                      <path d="M2 8 Q 50 2, 100 7 T 198 5" stroke="url(#g)" strokeWidth="3" strokeLinecap="round" />
                      <defs><linearGradient id="g" x1="0" x2="200"><stop stopColor="#7c3aed" /><stop offset="1" stopColor="#ec4899" /></linearGradient></defs>
                    </svg>
                  </span>
                </h1>

                <p className="text-gray-600 text-lg mb-8 max-w-lg">
                  Temukan konser favoritmu, rasakan euforia musik secara langsung, dan dapatkan tiketnya dengan mudah hanya di TicketTixora.
                </p>
                
                <div className="bg-white border border-gray-200 rounded-xl p-2 flex flex-col sm:flex-row gap-2 shadow-lg shadow-purple-100/60 mb-8 max-w-lg">
                  <div className="flex items-center gap-2 flex-1 px-3 py-2">
                    <Search size={18} className="text-gray-400 shrink-0" />
                    <input type="text" placeholder="Cari event, artis, atau lokasi..." className="flex-1 bg-transparent text-gray-800 placeholder-gray-400 focus:outline-none text-sm" />
                  </div>
                  <button className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 transition rounded-lg font-medium text-white text-sm flex items-center justify-center gap-2 shadow-md">Cari Event <ArrowRight size={16} /></button>
                </div>

                <div className="flex flex-wrap gap-8 text-sm">
                  {[{ val: "1.000+", label: "Event aktif" }, { val: "500K+", label: "Tiket terjual" }, { val: "4.9/5", label: "Rating pengguna" }].map((s) => (
                    <div key={s.label}><p className="text-2xl font-bold text-gray-900">{s.val}</p><p className="text-gray-500">{s.label}</p></div>
                  ))}
                </div>
              </div>

              {featured && (
                <div className="relative max-w-md w-full mx-auto lg:mx-0 lg:ml-auto">
                  <div className="absolute -inset-3 bg-gradient-to-tr from-purple-400 via-fuchsia-400 to-pink-400 rounded-3xl blur-xl opacity-40 animate-wiggle-slow" />
                  <div className="relative bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xl animate-float-slow">
                    <div className="relative h-56 overflow-hidden">
                      <img src={featured.image} alt={featured.title} className="w-full h-full object-cover" />
                      <span className="absolute top-3 left-3 bg-white text-xs font-medium px-2.5 py-1 rounded-md text-purple-700">{featured.genre}</span>
                      <span className="absolute top-3 right-3 bg-purple-600 text-white text-xs font-semibold px-2.5 py-1 rounded-md flex items-center gap-1"><TrendingUp size={12} /> Trending</span>
                    </div>
                    <div className="p-5">
                      <h3 className="font-semibold text-gray-900 text-lg mb-1">{featured.title}</h3>
                      <p className="text-sm text-purple-700 font-medium mb-3">{featured.artist}</p>
                      <div className="space-y-1.5 text-sm text-gray-600 mb-4">
                        <p className="flex items-center gap-2"><Calendar size={14} className="text-purple-600" />{formatDate(featured.date)}</p>
                        <p className="flex items-center gap-2"><MapPin size={14} className="text-purple-600" />{featured.venue || featured.location}</p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                        <span className="text-purple-700 font-semibold">{formatRupiah(featured.minPrice)}</span>
                        <span className="flex items-center gap-1 text-sm text-gray-600"><Star size={14} className="text-amber-500 fill-amber-500" /> 5.0</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* KATEGORI SECTION */}
          <section data-section="kategori" className="max-w-7xl mx-auto px-4 py-20">
            <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-purple-700 bg-purple-100 px-3 py-1 rounded-full mb-3"><Sparkles size={12} /> Jelajahi</span>
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">Kategori event</h2>
                <p className="text-gray-500">{genres.length} genre tersedia dari database kami.</p>
              </div>
            </div>

            {genres.length > 0 ? (
              <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 pt-2 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
                {genres.map((genre) => {
                  const Icon = getGenreIcon(genre);
                  return (
                    <button 
                      key={genre} 
                      onClick={() => setActivePage("jelajah")}
                      className="snap-start shrink-0 w-36 sm:w-40 group relative bg-white border border-gray-200 rounded-2xl p-5 flex flex-col items-center gap-3 transition-all duration-300 hover:border-purple-400 hover:shadow-xl hover:shadow-purple-100 hover:-translate-y-1 overflow-hidden text-center"
                    >
                      <span className="absolute inset-0 bg-purple-500/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out" />
                      <span className="relative w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600 transition-colors duration-300 group-hover:animate-wiggle group-hover:bg-purple-100 group-hover:text-purple-700">
                        <Icon size={22} />
                      </span>
                      <span className="relative font-semibold text-gray-900 transition-colors duration-300 group-hover:text-purple-800 text-sm leading-tight line-clamp-2">{genre}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-10">Belum ada kategori tersedia.</p>
            )}
          </section>

          {/* EVENT POPULER SECTION */}
          <section className="bg-gradient-to-b from-[#faf8fe] to-white border-y border-purple-100 py-20">
            <div className="max-w-7xl mx-auto px-4">
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
                <div>
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-purple-700 bg-purple-100 px-3 py-1 rounded-full mb-3"><TrendingUp size={12} /> Trending</span>
                  <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">Event populer</h2>
                  <p className="text-gray-500">Event yang paling banyak dicari minggu ini — diambil langsung dari database TicketTixora.</p>
                </div>
                <button onClick={() => setActivePage("jelajah")} className="inline-flex items-center gap-1.5 text-sm font-medium text-purple-700 hover:text-purple-900 group">Lihat semua event <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></button>
              </div>

              {events.length === 0 ? (<p className="text-gray-500 text-center py-10">Belum ada event yang tersedia.</p>) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {events.map((event) => {
                    const isHovered = hoveredEvent === event.id;
                    return (
                      <div key={event.id} onMouseEnter={() => setHoveredEvent(event.id)} onMouseLeave={() => setHoveredEvent(null)} className="group relative">
                        <div className="absolute inset-0 bg-purple-600 rounded-2xl translate-y-3 opacity-0 group-hover:opacity-100 group-hover:translate-y-4 transition-all duration-300 blur-sm" />
                        <div className="relative bg-white border border-gray-200 rounded-2xl overflow-hidden transition-all duration-300 group-hover:-translate-y-1 group-hover:border-purple-400 flex flex-col h-full">
                          <div className="relative h-44 overflow-hidden">
                            <img src={event.image} alt={event.title} className={`w-full h-full object-cover transition-transform duration-700 ${isHovered ? "scale-110" : "scale-100"}`} />
                            <span className="absolute top-3 left-3 bg-white/95 backdrop-blur text-xs font-medium px-2.5 py-1 rounded-md text-purple-700">{event.genre}</span>
                          </div>
                          <div className="p-5 flex flex-col flex-1">
                            <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2 transition-colors duration-300 group-hover:text-purple-800">{event.title}</h3>
                            <p className="text-xs text-purple-700 font-medium mb-3">{event.artist}</p>
                            <div className="space-y-1.5 text-sm text-gray-600 mb-4">
                              <p className="flex items-center gap-2"><Calendar size={14} className="text-purple-600" />{formatDate(event.date)}</p>
                              <p className="flex items-center gap-2 line-clamp-1"><MapPin size={14} className="text-purple-600 shrink-0" />{event.venue || event.location}</p>
                            </div>
                            <div className="mt-auto flex items-center justify-between pt-3 border-t border-gray-100">
                              <div><p className="text-[11px] text-gray-400">Mulai dari</p><p className="text-purple-700 font-semibold">{formatRupiah(event.minPrice)}</p></div>
                              <Link href={`/events/${event.id}`} className="px-4 py-2 bg-purple-600 text-white text-sm rounded-lg font-medium hover:bg-purple-700 transition">Lihat detail</Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* FITUR SECTION */}
          <section className="py-20">
            <div className="max-w-7xl mx-auto px-4">
              <div className="mb-12 max-w-2xl">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-purple-700 bg-purple-100 px-3 py-1 rounded-full mb-3"><ShieldCheck size={12} /> Kenapa kami?</span>
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">Kenapa harus TicketTixora?</h2>
                <p className="text-gray-600 leading-relaxed">Kami bukan sekadar platform tiket. Kami membangun ekosistem end-to-end yang menghubungkan <strong>penonton</strong>, <strong>penyelenggara</strong>, dan <strong>artis</strong>.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {features.map((feature, idx) => {
                  const Icon = feature.icon;
                  return (
                    <div key={feature.title} className="group relative bg-white border border-gray-200 rounded-2xl p-6 transition-all duration-300 hover:border-purple-300 hover:shadow-xl hover:-translate-y-1 overflow-hidden" style={{ transitionDelay: `${idx * 40}ms` }}>
                      <div className={`absolute -top-16 -right-16 w-32 h-32 rounded-full bg-gradient-to-br ${feature.gradient} opacity-10 group-hover:opacity-25 transition-opacity duration-500 blur-2xl`} />
                      <span className={`relative w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} text-white flex items-center justify-center mb-4 shadow-lg group-hover:animate-wiggle`}><Icon size={22} /></span>
                      <div className="flex items-center gap-2 mb-2"><h3 className="font-semibold text-gray-900">{feature.title}</h3></div>
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-2 py-0.5 rounded mb-3">{feature.badge}</span>
                      <p className="text-sm text-gray-600 leading-relaxed">{feature.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* TESTIMONI SECTION */}
          <section className="bg-gradient-to-b from-[#faf8fe] to-white border-y border-purple-100 py-20">
            <div className="max-w-7xl mx-auto px-4">
              <div className="mb-12 max-w-2xl">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-purple-700 bg-purple-100 px-3 py-1 rounded-full mb-3"><Star size={12} /> Testimoni</span>
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">Kata pengguna kami</h2>
                <p className="text-gray-500">Ribuan orang — penonton maupun penyelenggara — sudah memakai TicketTixora.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {testimonials.map((t, idx) => (
                  <div key={t.name} className="group relative bg-white border border-gray-200 rounded-2xl p-6 transition-all duration-300 hover:border-purple-300 hover:shadow-2xl hover:shadow-purple-200/60 hover:-translate-y-1.5" style={{ transitionDelay: `${idx * 60}ms` }}>
                    <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-2 py-1 rounded">{t.highlight}</span>
                    </div>
                    <div className="flex gap-0.5 mb-4">
                      {[...Array(t.rating)].map((_, j) => (<Star key={j} size={14} className="text-amber-500 fill-amber-500" />))}
                    </div>
                    <p className="text-gray-700 text-sm leading-relaxed mb-5">"{t.text}"</p>
                    <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
                      <div className="relative">
                        <div className="absolute inset-0 rounded-full bg-purple-500 opacity-0 group-hover:opacity-100 blur-md transition-opacity duration-300" />
                        <img src={t.avatar} alt={t.name} className="relative w-11 h-11 rounded-full object-cover ring-2 ring-white transition-transform duration-300 group-hover:scale-110" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 text-sm flex items-center gap-1">{t.name} <CheckCircle2 size={12} className="text-emerald-500" /></p>
                        <p className="text-xs text-gray-500">{t.role}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* CTA BANNER SECTION */}
          <section className="max-w-7xl mx-auto px-4 py-20">
            <div className="relative overflow-hidden rounded-3xl shadow-2xl">
              <div className="absolute inset-0">
                <img src="https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=2000&auto=format&fit=crop" alt="Konser" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-purple-900/80 mix-blend-multiply" />
                <div className="absolute inset-0 bg-black/30" />
              </div>
              <div className="relative px-6 py-20 md:px-16 md:py-28 flex flex-col items-center text-center text-white">
                <span className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase mb-6 border border-white/30 shadow-lg">
                  <Sparkles size={14} className="text-amber-300" /> Penawaran Spesial
                </span>
                <h2 className="text-3xl md:text-5xl lg:text-6xl font-extrabold mb-6 leading-tight drop-shadow-lg max-w-4xl">
                  Siap Menikmati Keseruan <br className="hidden md:block"/>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-yellow-400">Event Impianmu?</span>
                </h2>
                <p className="text-lg md:text-xl text-purple-100 mb-10 max-w-2xl font-medium drop-shadow-md">
                  Jangan sampai kehabisan! Bergabunglah dengan ratusan ribu penonton lainnya dan dapatkan tiket resmi tanpa antre, langsung dari genggamanmu.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                  <button onClick={() => setActivePage("jelajah")} className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-amber-400 to-yellow-500 text-purple-950 rounded-xl font-bold text-lg hover:from-amber-300 hover:to-yellow-400 transition-all shadow-[0_0_20px_rgba(251,191,36,0.4)] hover:shadow-[0_0_30px_rgba(251,191,36,0.6)] hover:-translate-y-1">
                    Cari Tiket Sekarang <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />
                  </button>
                  <Link href="/register" className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white/10 backdrop-blur-md border-2 border-white/40 text-white rounded-xl font-bold text-lg hover:bg-white/20 transition-all hover:-translate-y-1">
                    Buat Akun
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ================= HALAMAN: JELAJAH ================= */}
      {activePage === "jelajah" && (
        <div className="bg-[#fcfcfc] min-h-screen animate-pop-in py-10">
          <div className="max-w-7xl mx-auto px-4">
            
            {/* Header Controls */}
            <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
              <button className="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition shadow-sm">
                <SlidersHorizontal size={16} /> Filter
              </button>
              
              <button className="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition shadow-sm">
                Urutkan <ChevronDown size={16} />
              </button>
            </div>

            {/* Grid Events */}
            {events.length === 0 ? (
              <div className="text-center py-20 text-gray-500">Belum ada event tersedia.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {events.map((event) => (
                  <Link href={`/events/${event.id}`} key={event.id} className="group bg-white border border-gray-200 rounded-2xl overflow-hidden hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 flex flex-col">
                    
                    {/* Image */}
                    <div className="relative h-48 overflow-hidden bg-gray-100">
                      <img src={event.image} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>

                    {/* Content */}
                    <div className="p-5 flex flex-col flex-1">
                      <h3 className="font-bold text-gray-900 text-[17px] leading-snug mb-2 line-clamp-2 group-hover:text-purple-700 transition-colors">
                        {event.title}
                      </h3>
                      
                      <div className="flex items-center gap-2 text-xs font-medium text-gray-500 mb-4">
                        <Calendar size={14} className="text-purple-600" /> 
                        {formatDate(event.date)}
                      </div>

                      <div className="mt-auto">
                        <p className="text-lg font-extrabold text-gray-900 mb-3">
                          {event.minPrice === 0 ? "Gratis" : formatRupiah(event.minPrice)}
                        </p>
                        
                        {/* Artist Info */}
                        <div className="pt-3 border-t border-gray-100 flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center text-[10px] font-bold text-purple-700 flex-shrink-0">
                            {event.artist ? event.artist.charAt(0) : "A"}
                          </div>
                          <p className="text-xs font-medium text-gray-500 truncate">
                            {event.artist}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= HALAMAN: TENTANG ================= */}
      {activePage === "tentang" && (
        <div className="bg-white min-h-screen animate-pop-in pb-20">
          <div className="max-w-7xl mx-auto px-4 pt-12">
            <h1 className="text-3xl md:text-5xl font-bold text-center text-gray-900 mb-10">Your Professional Ticketing Partner</h1>
            
            {/* Banner Image */}
            <div className="relative rounded-3xl overflow-hidden mb-16 shadow-2xl h-[300px] md:h-[450px]">
              <img src="https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=2000&auto=format&fit=crop" alt="Welcome TicketTixora" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-purple-900/70 flex flex-col justify-center px-8 md:px-16 text-white">
                <h2 className="text-4xl md:text-6xl font-extrabold mb-4 max-w-lg leading-tight">
                  Welcome to <br/> TicketTixora
                </h2>
                <p className="text-lg md:text-xl max-w-md opacity-90">Platform tiket event terpercaya untuk semua kalangan.</p>
              </div>
            </div>

            {/* Konten Text */}
            <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-12 mb-16">
              <div className="md:col-span-2 space-y-6 text-gray-600 leading-relaxed text-[15px]">
                <p>
                  TicketTixora merupakan platform penyedia Ticket Management Service (TMS) untuk mendukung setiap acara ataupun tempat wisata sekaligus yang membutuhkan sistem manajemen tiket, dan memberikan kemudahan dengan pemanfaatan teknologi bagi penyelenggara untuk membuat, memasarkan, menjual dan mendistribusikan hingga menyediakan laporan tiket acara secara mandiri.
                </p>
                <p>
                  TicketTixora memiliki tujuan bahwa teknologi unggul yang kami miliki dapat memudahkan, menguatkan dan memuaskan seluruh penyelenggara maupun penyedia lokasi, dari mulai pendistribusian, manajemen tiket maupun penyediaan laporan pra-acara hingga akhir acara.
                </p>
                <p>
                  TicketTixora terbit pada tahun 2021 dan sudah ada ribuan acara yang berkolaborasi dengan jutaan ribu pembeli yang tersebar di seluruh Indonesia bahkan lintas negara. Kini giliran anda untuk mendapatkan kemudahan tersebut.
                </p>
              </div>
              
              {/* Statistik Samping */}
              <div className="space-y-8 border-l-4 border-purple-200 pl-8">
                <div>
                  <h3 className="text-4xl font-extrabold text-gray-900">5.737.217++</h3>
                  <p className="text-sm font-medium text-gray-500 mt-1">Ticket Handling</p>
                </div>
                <div>
                  <h3 className="text-4xl font-extrabold text-gray-900">2.987++</h3>
                  <p className="text-sm font-medium text-gray-500 mt-1">Events</p>
                </div>
                <div>
                  <h3 className="text-4xl font-extrabold text-gray-900">87++</h3>
                  <p className="text-sm font-medium text-gray-500 mt-1">Cities</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= HALAMAN: HUBUNGI KAMI ================= */}
      {activePage === "hubungi" && (
        <div className="bg-white min-h-screen animate-pop-in py-16">
          <div className="max-w-5xl mx-auto px-4">
            <div className="mb-12">
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Hubungi Kami</h1>
              <p className="text-gray-600">Jika Anda memiliki pertanyaan seputar kerja sama atau mengalami kendala terkait tiket, silakan hubungi kami melalui kontak yang tersedia.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
              {/* Info Kiri */}
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <MapPin className="text-gray-800 shrink-0 mt-1" size={20} />
                  <p className="text-gray-600 text-sm leading-relaxed">
                    Griya Karanganyar 2, Jl. Karanganyar Raya Blok A1, RT.01/RW. 46 Karanganyar, Wedomartani, Kec. Ngemplak, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55584
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <Phone className="text-gray-800 shrink-0" size={20} />
                  <p className="text-gray-600 text-sm">+62 821-3767-6220</p>
                </div>
                <div className="flex items-center gap-4">
                  <Mail className="text-gray-800 shrink-0" size={20} />
                  <p className="text-gray-600 text-sm">cs@tickettixora.co.id</p>
                </div>
              </div>

              {/* Form Kanan */}
              <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-xl">
                <h3 className="font-bold text-gray-900 text-xl mb-6">Terhubung dengan kami</h3>
                <form className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap <span className="text-red-500">*</span></label>
                    <input type="text" placeholder="Masukkan nama lengkap Anda" className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-purple-600 text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-red-500">*</span></label>
                    <input type="email" placeholder="Masukkan email Anda" className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-purple-600 text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Subject <span className="text-red-500">*</span></label>
                    <select className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-purple-600 text-sm text-gray-500">
                      <option>Pilih subject</option>
                      <option>Kerja Sama</option>
                      <option>Kendala Tiket</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Pesan</label>
                    <textarea rows="4" placeholder="Masukkan pesan anda" className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-purple-600 text-sm"></textarea>
                  </div>
                  <button type="button" className="w-full py-3 bg-purple-600 text-white rounded-lg font-bold hover:bg-purple-700 transition mt-2">Kirim Pesan</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= FOOTER ================= */}
      <footer className="bg-[#1a0b2e] text-purple-200 pt-16 pb-8 border-t border-purple-900">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
            
            <div className="col-span-1 md:col-span-1">
              <div onClick={() => setActivePage("beranda")} className="flex items-center cursor-pointer group mb-4">
                {/* LOGO FOOTER DIPERBESAR */}
                <div className="relative w-24 h-24 md:w-28 md:h-28 flex-shrink-0">
                  <img src="/logo.png" alt="TicketTixora Logo" className="w-full h-full object-contain" style={{ transform: "rotate(-10deg)" }} />
                </div>
                {/* FONT FOOTER Ditarik Mendekat */}
                <span className={`${lobster.className} -ml-3 md:-ml-4 text-3xl md:text-4xl tracking-wide bg-gradient-to-r from-purple-200 via-fuchsia-300 to-amber-200 bg-clip-text text-transparent whitespace-nowrap`}>
                  TicketTixora
                </span>
              </div>
              <p className="text-sm font-medium text-white mb-6">Your Professional Ticketing Partner</p>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4 text-sm">Tentang Kami</h4>
              <ul className="space-y-3 text-sm font-light">
                <li><button onClick={() => setActivePage("tentang")} className="hover:text-white transition">Tentang Kami</button></li>
                <li><button onClick={() => setActivePage("beranda")} className="hover:text-white transition">Our Journey</button></li>
                <li><button onClick={() => setActivePage("hubungi")} className="hover:text-white transition">Hubungi Kami</button></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4 text-sm">Informasi</h4>
              <ul className="space-y-3 text-sm font-light">
                <li><Link href="/terms" className="hover:text-white transition">Syarat & Ketentuan</Link></li>
                <li><Link href="/privacy" className="hover:text-white transition">Kebijakan Privasi & Pemrosesan Data</Link></li>
                <li><Link href="/faq" className="hover:text-white transition">FAQ</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4 text-sm">Kategori Event</h4>
              <ul className="space-y-3 text-sm font-light">
                <li><button onClick={() => setActivePage("jelajah")} className="hover:text-white transition">Musik</button></li>
                <li><button onClick={() => setActivePage("jelajah")} className="hover:text-white transition">Pameran</button></li>
                <li><button onClick={() => setActivePage("jelajah")} className="hover:text-white transition">Wahana</button></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-purple-800/50 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-purple-300">
            <p>© {new Date().getFullYear()} TicketTixora. Hak Cipta Dilindungi.</p>
          </div>
        </div>
      </footer>
    </>
  );
}