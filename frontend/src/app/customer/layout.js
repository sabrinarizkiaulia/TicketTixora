"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, CalendarDays, Heart, ShoppingBag, CreditCard, Ticket,
  UserRound, Settings, LogOut, Menu, X, Sparkles, Bell, ChevronDown
} from "lucide-react";
import { getToken, getStoredUser, clearSession } from "@/lib/api";

const menuGroups = [
  { title: "MENU UTAMA", menus: [
      { label: "Dashboard", href: "/customer", icon: LayoutDashboard },
      { label: "Cari Konser", href: "/customer/events", icon: CalendarDays },
      { label: "Favorit", href: "/customer/favorites", icon: Heart },
  ]},
  { title: "TRANSAKSI", menus: [
      { label: "Pesanan Saya", href: "/customer/orders", icon: ShoppingBag },
      { label: "Pembayaran", href: "/customer/payments", icon: CreditCard },
      { label: "E-Tiket Saya", href: "/customer/tickets", icon: Ticket },
  ]},
];

export default function CustomerLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const token = getToken();
    const storedUser = getStoredUser();

    if (!token) {
      router.replace("/login");
      return;
    }

    const role = storedUser?.role?.toUpperCase();
    if (role && role !== "USER") {
      if (role === "ADMIN") router.replace("/admin");
      else if (role === "EO") router.replace("/organizer");
      else router.replace("/login");
      return;
    }

    setUser(storedUser);
    setChecking(false);
  }, [router]);

  const handleLogout = () => {
    clearSession();
    router.replace("/login");
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#7541A6]/20 border-t-[#7541A6]" />
          <p className="mt-4 text-sm font-bold text-slate-500">Memuat halaman...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      
      {/* OVERLAY MOBILE SIDEBAR */}
      {sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#1E112B]/70 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#1E112B] transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-white/5 px-6">
          <Link href="/customer" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#7541A6] to-[#4A2C5A] text-white shadow-lg transition-transform group-hover:scale-105">
              <Ticket size={18} className="rotate-[-12deg]" />
            </div>
            <span className="text-xl font-black text-white">
              Ticket<span className="text-[#B591D9]">Tixora</span>
            </span>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden">
            <X size={20} />
          </button>
        </div>

        <div className="border-b border-white/5 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#B591D9] to-[#7541A6] text-sm font-bold text-white shadow-md">
              {user?.name?.charAt(0)?.toUpperCase() || "C"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{user?.name || "Customer"}</p>
              <p className="text-[11px] font-semibold text-[#B591D9] flex items-center gap-1">
                <Sparkles size={10} /> Customer
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-6 custom-scrollbar">
          {menuGroups.map((group) => (
            <div key={group.title}>
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.15em] text-[#B591D9]/60">
                {group.title}
              </p>
              <div className="space-y-1.5">
                {group.menus.map((item) => {
                  const Icon = item.icon;
                  const active = item.href === "/customer" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-300 ${
                        active ? "bg-gradient-to-r from-[#7541A6] to-[#5A2D80] text-white shadow-md shadow-[#7541A6]/20" : "text-slate-400 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      {active && <span className="absolute -left-4 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-md bg-[#B591D9]" />}
                      <Icon size={18} className={`transition-colors ${active ? "text-white" : "text-slate-500 group-hover:text-[#B591D9]"}`} />
                      <span className="flex-1">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* TOMBOL KELUAR DI SIDEBAR (TANPA PROFIL & PENGATURAN) */}
        <div className="border-t border-white/5 p-4">
          <button 
            type="button" 
            onClick={handleLogout} 
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
          >
            <LogOut size={18} /> Keluar
          </button>
        </div>
      </aside>

      {/* AREA KONTEN UTAMA (KANAN) */}
      <div className="min-h-screen lg:ml-[260px] flex flex-col">
        
        {/* TOP NAVBAR */}
        <header className="sticky top-0 z-30 flex h-20 w-full items-center justify-between bg-[#1E112B] px-6 border-b border-white/10">
          
          {/* KIRI: Tombol Menu (Mobile) */}
          <div className="flex items-center gap-4 flex-1">
            <button type="button" onClick={() => setSidebarOpen(true)} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden">
              <Menu size={22} />
            </button>
          </div>

          {/* KANAN: Notifikasi & Profil */}
          <div className="flex items-center gap-4">
            {/* Tombol Notifikasi */}
            <button className="relative rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-colors">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 flex h-2 w-2 rounded-full bg-red-500"></span>
            </button>

            {/* Dropdown Profil */}
            <div className="relative">
              <button 
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-3 rounded-full border border-white/10 bg-white/5 py-1.5 pl-1.5 pr-3 hover:bg-white/10 transition-colors"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#B591D9] to-[#7541A6] text-sm font-bold text-white shadow-md">
                  {user?.name?.charAt(0)?.toUpperCase() || "C"}
                </div>
                <span className="text-sm font-bold text-white hidden sm:block max-w-[100px] truncate">
                  {user?.name || "Customer"}
                </span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              {/* Menu Dropdown Profil (Hanya Profil & Pengaturan) */}
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-100 bg-white py-2 shadow-xl">
                  <Link href="/customer/profile" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                    <UserRound size={16} /> Profil Saya
                  </Link>
                  <Link href="/customer/setting" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                    <Settings size={16} /> Pengaturan
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* AREA HALAMAN (PAGE) */}
        <main className="mx-auto w-full max-w-[1400px] p-5 sm:p-7 lg:p-9 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}