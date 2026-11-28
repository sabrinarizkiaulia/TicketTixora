import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Link from "next/link";
import {
  Search,
  Music,
  Mic,
  Wrench,
  Palette,
  Trophy,
  Calendar,
  MapPin,
  ShieldCheck,
  Zap,
  Wallet,
  Headphones,
  ArrowRight,
  Ticket,
  CheckCircle2,
  Star,
  Users,
} from "lucide-react";

export default function LandingPage() {
  const popularEvents = [
    {
      id: 1,
      title: "Java Jazz Festival 2025",
      category: "Konser",
      date: "12 Juli 2025",
      location: "Jakarta Convention Center",
      price: "Rp 500.000",
      rating: 4.9,
      sold: "1.2rb",
      image: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?q=80&w=800&auto=format&fit=crop",
    },
    {
      id: 2,
      title: "Tech Summit Indonesia",
      category: "Seminar",
      date: "20 Agustus 2025",
      location: "ICE BSD, Tangerang",
      price: "Rp 250.000",
      rating: 4.8,
      sold: "850",
      image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800&auto=format&fit=crop",
    },
    {
      id: 3,
      title: "Dewa 19 Reunion",
      category: "Konser",
      date: "5 September 2025",
      location: "Gelora Bung Karno",
      price: "Rp 750.000",
      rating: 5.0,
      sold: "2.5rb",
      image: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?q=80&w=800&auto=format&fit=crop",
    },
    {
      id: 4,
      title: "Startup Pitch Day",
      category: "Seminar",
      date: "18 Oktober 2025",
      location: "Bali Nusa Dua",
      price: "Rp 150.000",
      rating: 4.7,
      sold: "320",
      image: "https://images.unsplash.com/photo-1556761175-b413da4baf72?q=80&w=800&auto=format&fit=crop",
    },
    {
      id: 5,
      title: "Blackpink World Tour",
      category: "Konser",
      date: "1 November 2025",
      location: "Gelora Bung Karno",
      price: "Rp 2.500.000",
      rating: 5.0,
      sold: "5rb",
      image: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?q=80&w=800&auto=format&fit=crop",
    },
    {
      id: 6,
      title: "AI & Future Summit",
      category: "Seminar",
      date: "12 Desember 2025",
      location: "Surabaya Convention Center",
      price: "Rp 350.000",
      rating: 4.8,
      sold: "1rb",
      image: "https://images.unsplash.com/photo-1591115765373-5207764f72e7?q=80&w=800&auto=format&fit=crop",
    },
  ];

  // Kategori mengikuti data di database (genres / kategori event)
  const categories = [
    { name: "Konser", icon: Music },
    { name: "Seminar", icon: Mic },
    { name: "Workshop", icon: Wrench },
    { name: "Pameran", icon: Palette },
    { name: "Olahraga", icon: Trophy },
  ];

  const features = [
    {
      title: "Pembayaran Aman",
      desc: "Transaksi terenkripsi dengan berbagai metode pembayaran terpercaya.",
      icon: ShieldCheck,
    },
    {
      title: "E-Ticket Instan",
      desc: "Tiket langsung dikirim ke email, tanpa perlu cetak fisik.",
      icon: Zap,
    },
    {
      title: "Harga Terbaik",
      desc: "Dapatkan harga resmi tanpa biaya tersembunyi.",
      icon: Wallet,
    },
    {
      title: "Dukungan 24/7",
      desc: "Tim customer support siap membantu kapan pun kamu butuh.",
      icon: Headphones,
    },
  ];

  const testimonials = [
    {
      name: "Rizky Pratama",
      role: "Penonton Konser, Jakarta",
      text: "Beli tiket festival cuma butuh dua menit. QR code langsung masuk email, gak perlu antre di loket lagi.",
    },
    {
      name: "Anisa Rahmawati",
      role: "Mahasiswi, Depok",
      text: "Harga tiket seminar jelas dari awal dan ada diskon mahasiswa. Sangat membantu.",
    },
    {
      name: "Dimas Saputra",
      role: "Penyelenggara Komunitas",
      text: "Penjualan tiket event komunitas kami naik dua kali lipat sejak pakai TicketTixora.",
    },
  ];

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* ================= HERO ================= */}
        <section className="bg-[#faf8fe] border-b border-purple-100">
          <div className="max-w-7xl mx-auto px-4 py-16 md:py-24 grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="inline-flex items-center gap-2 bg-white border border-purple-200 px-3 py-1 rounded-full text-xs font-medium text-purple-700 mb-6">
                <Ticket size={14} />
                Platform tiket event terpercaya
              </span>

              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight mb-5">
                Pesan tiket event favoritmu,{" "}
                <span className="text-purple-700">tanpa antre.</span>
              </h1>

              <p className="text-gray-600 text-lg mb-8 max-w-lg">
                Dari konser hingga seminar. Bayar online, tiket langsung masuk
                email dalam hitungan menit.
              </p>

              <div className="bg-white border border-gray-200 rounded-xl p-2 flex flex-col sm:flex-row gap-2 shadow-sm mb-6 max-w-lg">
                <div className="flex items-center gap-2 flex-1 px-3 py-2">
                  <Search size={18} className="text-gray-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Cari event atau lokasi..."
                    className="flex-1 bg-transparent text-gray-800 placeholder-gray-400 focus:outline-none text-sm"
                  />
                </div>
                <button className="px-5 py-2.5 bg-purple-700 hover:bg-purple-800 transition rounded-lg font-medium text-white text-sm flex items-center justify-center gap-2">
                  Cari Event
                  <ArrowRight size={16} />
                </button>
              </div>

              <div className="flex flex-wrap gap-8 text-sm">
                <div>
                  <p className="text-2xl font-bold text-gray-900">1.000+</p>
                  <p className="text-gray-500">Event aktif</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">500K+</p>
                  <p className="text-gray-500">Tiket terjual</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">4.9/5</p>
                  <p className="text-gray-500">Rating pengguna</p>
                </div>
              </div>
            </div>

            <div className="relative max-w-md w-full mx-auto lg:mx-0 lg:ml-auto">
              <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-md">
                <div className="relative h-56">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={popularEvents[2].image}
                    alt={popularEvents[2].title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 bg-white text-xs font-medium px-2.5 py-1 rounded-md text-purple-700">
                    {popularEvents[2].category}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="font-semibold text-gray-900 text-lg mb-3">
                    {popularEvents[2].title}
                  </h3>
                  <div className="space-y-1.5 text-sm text-gray-600 mb-4">
                    <p className="flex items-center gap-2">
                      <Calendar size={14} className="text-purple-600" />
                      {popularEvents[2].date}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin size={14} className="text-purple-600" />
                      {popularEvents[2].location}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                    <span className="text-purple-700 font-semibold">
                      {popularEvents[2].price}
                    </span>
                    <span className="flex items-center gap-1 text-sm text-gray-600">
                      <Star size={14} className="text-amber-500 fill-amber-500" />
                      {popularEvents[2].rating}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= KATEGORI ================= */}
        <section className="max-w-7xl mx-auto px-4 py-20">
          <div className="mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
              Kategori event
            </h2>
            <p className="text-gray-500">
              Pilih jenis acara yang ingin kamu jelajahi.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.name}
                  className="group relative bg-white border border-gray-200 rounded-xl p-5 flex flex-col items-center gap-3 transition-all duration-300 hover:border-purple-400 hover:shadow-lg hover:shadow-purple-200 hover:-translate-y-1 overflow-hidden"
                >
                  {/* Background ungu saat hover */}
                  <span className="absolute inset-0 bg-purple-700 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />

                  <span className="relative w-11 h-11 rounded-lg bg-purple-100 flex items-center justify-center text-purple-700 group-hover:bg-white/20 group-hover:text-white transition-colors duration-300">
                    <Icon size={20} />
                  </span>
                  <span className="relative font-medium text-gray-900 group-hover:text-white transition-colors duration-300 text-sm">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ================= EVENT POPULER ================= */}
        <section className="bg-[#faf8fe] border-y border-purple-100 py-20">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                  Event populer
                </h2>
                <p className="text-gray-500">
                  Event yang paling banyak dicari minggu ini.
                </p>
              </div>
              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-purple-700 hover:text-purple-900"
              >
                Lihat semua event
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {popularEvents.map((event) => (
                <div
                  key={event.id}
                  className="group relative"
                >
                  {/* Shadow ungu di belakang card saat hover */}
                  <div className="absolute inset-0 bg-purple-700 rounded-2xl translate-y-3 opacity-0 group-hover:opacity-100 group-hover:translate-y-4 transition-all duration-300 blur-sm" />

                  {/* Card utama */}
                  <div className="relative bg-white border border-gray-200 rounded-2xl overflow-hidden transition-all duration-300 group-hover:-translate-y-1 group-hover:border-purple-400 flex flex-col h-full">
                    <div className="relative h-44 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={event.image}
                        alt={event.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-3 left-3 bg-white text-xs font-medium px-2.5 py-1 rounded-md text-purple-700">
                        {event.category}
                      </span>
                    </div>
                    <div className="p-5 flex flex-col flex-1">
                      <h3 className="font-semibold text-gray-900 mb-3 line-clamp-2 transition-colors duration-300 group-hover:text-purple-800">
                        {event.title}
                      </h3>
                      <div className="space-y-1.5 text-sm text-gray-600 mb-4">
                        <p className="flex items-center gap-2">
                          <Calendar size={14} className="text-purple-600" />
                          {event.date}
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin size={14} className="text-purple-600" />
                          {event.location}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-500 mb-4">
                        <span className="flex items-center gap-1">
                          <Star size={12} className="text-amber-500 fill-amber-500" />
                          {event.rating}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users size={12} />
                          {event.sold} terjual
                        </span>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-3 border-t border-gray-100">
                        <div>
                          <p className="text-[11px] text-gray-400">Mulai dari</p>
                          <p className="text-purple-700 font-semibold">
                            {event.price}
                          </p>
                        </div>
                        <Link
                          href={`/events/${event.id}`}
                          className="px-4 py-2 bg-purple-700 text-white text-sm rounded-lg font-medium hover:bg-purple-800 transition group-hover:bg-purple-800"
                        >
                          Beli tiket
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= FITUR ================= */}
        <section className="py-20">
          <div className="max-w-7xl mx-auto px-4">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                Kenapa TicketTixora?
              </h2>
              <p className="text-gray-500">
                Kami buat proses beli tiket jadi lebih sederhana dan aman.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="bg-white border border-gray-200 rounded-xl p-6 transition-all duration-300 hover:border-purple-300 hover:shadow-md"
                  >
                    <span className="w-11 h-11 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center mb-4">
                      <Icon size={20} />
                    </span>
                    <h3 className="font-semibold text-gray-900 mb-1.5">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {feature.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================= TESTIMONI ================= */}
        <section className="bg-[#faf8fe] border-y border-purple-100 py-20">
          <div className="max-w-7xl mx-auto px-4">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                Kata pengguna kami
              </h2>
              <p className="text-gray-500">
                Ribuan orang sudah memesan tiket lewat TicketTixora.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {testimonials.map((t) => (
                <div
                  key={t.name}
                  className="bg-white border border-gray-200 rounded-xl p-6 transition-all duration-300 hover:border-purple-300 hover:shadow-md"
                >
                  <div className="flex gap-0.5 mb-4">
                    {[...Array(5)].map((_, j) => (
                      <Star
                        key={j}
                        size={14}
                        className="text-amber-500 fill-amber-500"
                      />
                    ))}
                  </div>
                  <p className="text-gray-700 text-sm leading-relaxed mb-5">
                    "{t.text}"
                  </p>
                  <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
                    <div className="w-9 h-9 rounded-full bg-purple-700 flex items-center justify-center text-white text-sm font-semibold">
                      {t.name[0]}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 text-sm">
                        {t.name}
                      </p>
                      <p className="text-xs text-gray-500">{t.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= CTA ================= */}
        <section className="max-w-7xl mx-auto px-4 py-20">
          <div className="bg-purple-800 rounded-2xl p-8 md:p-14 text-white">
            <div className="max-w-2xl">
              <h2 className="text-2xl md:text-4xl font-bold mb-3">
                Siap pesan tiket event berikutnya?
              </h2>
              <p className="text-purple-200 mb-8 leading-relaxed">
                Daftar gratis dan mulai jelajahi ribuan event di seluruh
                Indonesia.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-purple-800 rounded-lg font-semibold hover:bg-purple-50 transition"
                >
                  Daftar gratis
                  <ArrowRight size={16} />
                </Link>
                <Link
                  href="/events"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-white/40 text-white rounded-lg font-semibold hover:bg-white/10 transition"
                >
                  Jelajahi event
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-6 text-sm text-purple-200">
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={16} /> Gratis mendaftar
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={16} /> Tanpa biaya tersembunyi
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={16} /> E-ticket instan
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}