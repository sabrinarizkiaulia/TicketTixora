"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Ticket, Heart, ShoppingBag, QrCode, User, LogOut, Menu, X, Sparkles, ChevronDown, LayoutDashboard
} from "lucide-react";

function UserLinks({ mobile = false, role, closeMenus }) {
  const linkClass = mobile
    ? "block rounded-xl px-3 py-2.5 text-sm font-semibold text-[#3b324c] hover:bg-[#F6F3FB]"
    : "flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#3b324c] hover:bg-[#F6F3FB] hover:text-[#2d1454] transition-colors";

  return (
    <>
      {(role === "USER" || role === "CUSTOMER") && (
        <>
          <Link href="/customer" onClick={closeMenus} className={linkClass}>
            <Sparkles size={15} className="text-[#6429c2] inline mr-2" /> Dashboard Customer
          </Link>
          <Link href="/customer/tickets" onClick={closeMenus} className={linkClass}>
            <QrCode size={15} className="text-[#6429c2] inline mr-2" /> E-Ticket
          </Link>
          <Link href="/customer/orders" onClick={closeMenus} className={linkClass}>
            <ShoppingBag size={15} className="text-[#6429c2] inline mr-2" /> Pesanan
          </Link>
          <Link href="/customer/favorites" onClick={closeMenus} className={linkClass}>
            <Heart size={15} className="text-[#6429c2] inline mr-2" /> Favorit
          </Link>
          <Link href="/customer/profile" onClick={closeMenus} className={linkClass}>
            <User size={15} className="text-[#6429c2] inline mr-2" /> Profil
          </Link>
        </>
      )}
      {role === "ADMIN" && (
        <Link href="/admin" onClick={closeMenus} className={linkClass}>
          Panel Admin
        </Link>
      )}
      {role === "EO" && (
        <Link href="/organizer" onClick={closeMenus} className={linkClass}>
          Dashboard EO
        </Link>
      )}
    </>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    if (token && storedUser) {
      setUser(JSON.parse(storedUser));
      setIsLoggedIn(true);
    } else {
      setUser(null);
      setIsLoggedIn(false);
    }
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
  }, [pathname]);

  const role = user?.role?.toUpperCase();
  const dashboardPath = { USER: "/customer", EO: "/organizer", ADMIN: "/admin" }[role] || "/login";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("tixora_token");
    localStorage.removeItem("user");
    setIsLoggedIn(false);
    setUser(null);
    router.push("/login");
  };

  const closeMenus = () => {
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-[#ECE6F6] bg-white/95 backdrop-blur-md shadow-sm">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#2d1454] via-[#431d87] to-[#6f3bb8] text-white shadow-md">
            <Ticket size={22} className="rotate-[-12deg]" />
          </div>
          <span className="text-2xl font-black text-[#1e0f38]">Ticket<span className="text-[#6429c2]">Tixora</span></span>
        </Link>

        <div className="hidden lg:flex items-center gap-8">
          <Link href="/events" className="text-sm font-semibold text-[#554b66] hover:text-[#2d1454]">Jelajahi Konser</Link>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {isLoggedIn ? (
            <div className="relative">
              <button onClick={() => setUserDropdownOpen(!userDropdownOpen)} className="flex items-center gap-3 rounded-full border border-[#DFD7EB] bg-[#FAF8FD] py-1.5 pl-2 pr-4 hover:bg-[#F2EDFB]">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3b1b76] text-xs font-bold text-white">
                  {user?.name?.charAt(0) || "U"}
                </div>
                <span className="text-xs font-bold text-[#23153c] max-w-[100px] truncate">{user?.name}</span>
                <ChevronDown size={14} className="text-[#7c6f96]" />
              </button>
              {userDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setUserDropdownOpen(false)} />
                  <div className="absolute right-0 mt-2.5 w-64 rounded-2xl border border-[#ECE5F8] bg-white p-2 shadow-2xl z-50">
                    <Link href={dashboardPath} onClick={closeMenus} className="flex items-center gap-2 rounded-xl bg-purple-50 px-3 py-2.5 text-xs font-bold text-[#35166D] mb-1">
                      <LayoutDashboard size={16} /> Dashboard Saya
                    </Link>
                    <UserLinks role={role} closeMenus={closeMenus} />
                    <div className="mt-2 border-t border-[#F2EDFB] pt-2">
                      <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50">
                        <LogOut size={15} /> Keluar
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="rounded-full px-5 py-2.5 text-sm font-bold text-[#35166D] hover:bg-[#F4EFFB]">Masuk</Link>
              <Link href="/register" className="rounded-full bg-[#35166D] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#4e1d95]">Daftar</Link>
            </>
          )}
        </div>

        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2 text-[#35166D]">
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-[#ECE5F8] bg-white px-4 py-5 md:hidden">
          {isLoggedIn ? (
            <div className="space-y-2">
              <Link href={dashboardPath} onClick={closeMenus} className="block rounded-xl bg-purple-50 px-3 py-2.5 text-sm font-bold text-[#35166D]">Dashboard Saya</Link>
              <UserLinks mobile role={role} closeMenus={closeMenus} />
              <button onClick={handleLogout} className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600">Keluar</button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link href="/login" onClick={closeMenus} className="w-full text-center rounded-xl border py-2.5 text-sm font-bold text-[#35166D]">Masuk</Link>
              <Link href="/register" onClick={closeMenus} className="w-full text-center rounded-xl bg-[#35166D] py-2.5 text-sm font-bold text-white">Daftar</Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}