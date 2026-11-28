"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  PlusCircle,
  Ticket,
  Tags,
  ShoppingBag,
  Users,
  ScanLine,
  Wallet,
  FileBarChart,
  LogOut,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";

// STRUKTUR MENU FINAL (Tanpa Promosi, Lebih Rapi)
const menuSections = [
  {
    title: "Menu Utama",
    items: [
      { label: "Dashboard", href: "/organizer", icon: LayoutDashboard },
    ],
  },
  {
    title: "Event",
    items: [
      { label: "Semua Events", href: "/organizer/events", icon: CalendarDays },
      { label: "Buat Events", href: "/organizer/events/tambah", icon: PlusCircle },
    ],
  },
  {
    title: "Tiket",
    items: [
      { label: "Kategori Tiket", href: "/organizer/tiket/kategori", icon: Tags },
      { label: "Tiket Terjual", href: "/organizer/tiket/terjual", icon: Ticket },
    ],
  },
  {
    title: "Pesanan",
    items: [
      { label: "Semua Pesanan", href: "/organizer/penjualan", icon: ShoppingBag },
      { label: "Verifikasi Pembayaran", href: "/organizer/penjualan/pembayaran", icon: Wallet },
    ],
  },
  {
    title: "Peserta",
    items: [
      { label: "Data Peserta", href: "/organizer/peserta", icon: Users },
      { label: "Check-in", href: "/organizer/check-in", icon: ScanLine },
    ],
  },
  {
    title: "Keuangan & Laporan",
    items: [
      { label: "Laporan Penjualan", href: "/organizer/laporan", icon: FileBarChart },
      { label: "Pencairan Dana", href: "/organizer/keuangan", icon: Wallet },
    ],
  },
];

function getInitial(name) {
  return name?.charAt(0)?.toUpperCase() || "O";
}

export default function OrganizerLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  // Otomatis buka grup menu jika ada route aktif di dalamnya
  useEffect(() => {
    const next = {};
    menuSections.forEach((section) => {
      const hasActive = section.items.some((item) =>
        item.href === "/organizer"
          ? pathname === "/organizer"
          : pathname === item.href || pathname.startsWith(`${item.href}/`)
      );
      if (section.items.length > 1) {
        next[section.title] = hasActive;
      }
    });
    setOpenGroups((prev) => ({ ...prev, ...next }));
  }, [pathname]);

  // PERBAIKAN: Hanya menu dengan URL persis sama yang menyala (tidak dobel)
  const isActive = (href) => {
    if (href === "/organizer") return pathname === "/organizer";
    return pathname === href;
  };

  const toggleGroup = (title) => {
    setOpenGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("tixora_token");
    localStorage.removeItem("user");
    router.push("/login");
  };

  const displayName = user?.name || user?.full_name || "Organizer";
  const displayEmail = user?.email || "organizer@tickettixora.com";

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC] text-[#172033]">
      
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.1); border-radius: 4px; }
        .custom-scrollbar:hover::-webkit-scrollbar-thumb { background: rgba(196, 164, 108, 0.3); }
      `}</style>

      {/* OVERLAY MOBILE */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#1A0F21]/70 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* SIDEBAR KIRI (Tema Premium Emas) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#1A0F21] transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[1px] bg-gradient-to-b from-[#C4A46C]/50 via-transparent to-transparent" />

        {/* LOGO */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/5 px-5">
          <Link href="/organizer" className="flex items-center gap-3 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#C4A46C] to-[#8B6930] text-sm font-bold text-[#1A0F21] shadow-lg shadow-[#C4A46C]/20 transition-transform group-hover:scale-105">
              T
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold text-white tracking-wide">TicketVerse</p>
              <p className="text-[10px] font-medium uppercase tracking-widest text-[#C4A46C]">Organizer</p>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden">
            <X size={18} />
          </button>
        </div>

        {/* NAVIGASI MENU */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 custom-scrollbar">
          {menuSections.map((section) => {
            const isOpen = openGroups[section.title] ?? false;
            const hasSubmenu = section.items.length > 1;

            return (
              <div key={section.title} className="mb-1">
                <p className="mb-2 px-3 pt-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#C4A46C]/60">
                  {section.title}
                </p>

                {hasSubmenu ? (
                  <>
                    <button
                      type="button"
                      onClick={() => toggleGroup(section.title)}
                      className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                        isOpen ? "bg-white/5 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      {(() => {
                        const Icon = section.items[0].icon;
                        return <Icon size={18} className={isOpen ? "text-[#C4A46C]" : "text-slate-400 group-hover:text-[#C4A46C] transition-colors"} />;
                      })()}
                      <span className="flex-1 text-left">{section.title}</span>
                      <ChevronDown size={15} className={`text-slate-500 transition-transform duration-300 ${isOpen ? "rotate-180 text-[#C4A46C]" : ""}`} />
                    </button>

                    <div className={`grid transition-all duration-300 ease-in-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                      <div className="overflow-hidden">
                        <div className="relative mt-1 ml-[26px] border-l border-[#C4A46C]/30 pl-3 pb-1 space-y-1">
                          {section.items.map((item) => {
                            const active = isActive(item.href);
                            return (
                              <Link
                                key={`${section.title}-${item.label}`}
                                href={item.href}
                                className={`group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-200 ${
                                  active ? "bg-gradient-to-r from-[#C4A46C] to-[#E8D5A7] text-[#1A0F21] shadow-sm font-bold" : "text-slate-400 hover:bg-white/5 hover:text-white"
                                }`}
                              >
                                <item.icon size={14} className={active ? "text-[#1A0F21]" : "text-slate-500 group-hover:text-[#C4A46C] transition-colors"} />
                                <span className="flex-1 truncate">{item.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  section.items.map((item) => {
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={`${section.title}-${item.label}`}
                        href={item.href}
                        className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                          active ? "bg-gradient-to-r from-[#C4A46C] to-[#E8D5A7] text-[#1A0F21] shadow-sm font-bold" : "text-slate-300 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <item.icon size={18} className={active ? "text-[#1A0F21]" : "text-slate-400 group-hover:text-[#C4A46C] transition-colors"} />
                        <span className="flex-1 truncate">{item.label}</span>
                      </Link>
                    );
                  })
                )}
              </div>
            );
          })}
        </nav>

        {/* LOGOUT */}
        <div className="shrink-0 border-t border-white/5 p-3">
          <button onClick={handleLogout} className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400">
            <LogOut size={18} className="transition-transform group-hover:-translate-x-1" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* AREA KONTEN UTAMA */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* HEADER ATAS */}
        <header className="sticky top-0 z-30 shrink-0 border-b border-[#E2E8F0] bg-white/80 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button onClick={() => setSidebarOpen(true)} className="rounded-lg border border-[#E2E8F0] p-2 text-slate-600 hover:bg-slate-50 lg:hidden transition-colors">
                <Menu size={18} />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-bold leading-tight text-[#1A1F2E]">{displayName}</p>
                <p className="text-[11px] font-medium text-[#64748B]">{displayEmail}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#C4A46C] to-[#8B6930] text-sm font-bold text-[#1A0F21] shadow-md shadow-[#C4A46C]/20 ring-2 ring-white">
                {getInitial(displayName)}
              </div>
            </div>
          </div>
        </header>

        {/* AREA SCROLL KONTEN */}
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 custom-scrollbar">
          {children}
        </main>
      </div>
    </div>
  );
}