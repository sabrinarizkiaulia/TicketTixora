
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  verifySession,
  getDashboardPath,
  hasRole,
} from "@/lib/auth";
import { authApi } from "@/lib/api";

// Menu customer
const customerMenus = [
  { label: "Dashboard", href: "/customer", icon: "⌂" },
  { label: "Jelajahi Event", href: "/events", icon: "◈" },
  { label: "Tiket Saya", href: "/my-tickets", icon: "▤" },
  { label: "Riwayat Transaksi", href: "/transactions", icon: "◷" },
  { label: "Profil Saya", href: "/profile", icon: "◎" },
];

// Menu EO
const eoMenus = [
  { label: "Dashboard", href: "/organizer", icon: "⌂" },
  { label: "Event Saya", href: "/organizer/events", icon: "◈" },
  { label: "Tambah Event", href: "/organizer/events/tambah", icon: "+" },
  { label: "Penjualan", href: "/organizer/penjualan", icon: "▤" },
  { label: "Manajemen Tiket", href: "/organizer/tiket", icon: "▣" },
  { label: "Peserta", href: "/organizer/peserta", icon: "◎" },
  { label: "Check-in", href: "/organizer/check-in", icon: "✓" },
  { label: "Profil", href: "/organizer/profil", icon: "◷" },
];

// Menu admin
const adminMenus = [
  { label: "Dashboard", href: "/admin", icon: "⌂" },
  { label: "Manajemen Customer", href: "/admin/customer", icon: "◎" },
  { label: "Manajemen EO", href: "/admin/organizers", icon: "♙" },
  { label: "Manajemen Event", href: "/admin/events", icon: "◈" },
  { label: "Transaksi", href: "/admin/transactions", icon: "▤" },
];

// Mendukung USER dan CUSTOMER
const menuConfig = {
  USER: customerMenus,
  CUSTOMER: customerMenus,
  EO: eoMenus,
  ADMIN: adminMenus,
};

export default function DashboardShell({
  allowedRoles = [],
  title = "Dashboard",
  description = "",
  children,
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function checkAccess() {
      try {
        const profile = await verifySession();

        if (!active) return;

        if (!profile) {
          router.replace("/login");
          return;
        }

        const currentRole = String(profile.role || "").toUpperCase();

        if (!hasRole(currentRole, allowedRoles)) {
          router.replace(getDashboardPath(currentRole));
          return;
        }

        setUser({
          ...profile,
          role: currentRole,
        });
      } catch (error) {
        console.error("Gagal memverifikasi session:", error);

        if (active) {
          router.replace("/login");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    checkAccess();

    return () => {
      active = false;
    };
  }, [router, allowedRoles]);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  // Loading
  if (loading || !user) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-sm text-slate-500">
            Memverifikasi akses akun...
          </p>
        </div>
      </main>
    );
  }

  const role = user.role;
  const menus = menuConfig[role] || [];
  const dashboardPath = getDashboardPath(role);

  const isActive = (href) => {
    if (pathname === href) return true;

    if (["/customer", "/organizer", "/admin"].includes(href)) {
      return false;
    }

    return pathname.startsWith(href + "/");
  };

  const avatar = user.name?.charAt(0)?.toUpperCase() || "U";

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* SIDEBAR DESKTOP */}
      <aside className="hidden md:flex w-64 bg-white border-r border-slate-200 flex-col fixed inset-y-0 left-0 z-20">
        <div className="p-6 border-b border-slate-100">
          <Link href={dashboardPath}>
            <h1 className="text-2xl font-extrabold text-purple-700">
              Tixora.
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Event Ticketing Platform
            </p>
          </Link>
        </div>

        <div className="p-4 flex-1 overflow-y-auto">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-4">
            Main Menu
          </p>

          <nav className="space-y-1">
            {menus.map((menu) => {
              const active = isActive(menu.href);

              return (
                <Link
                  key={menu.href}
                  href={menu.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                    active
                      ? "bg-purple-600 text-white shadow-lg shadow-purple-100"
                      : "text-slate-600 hover:bg-purple-50 hover:text-purple-700"
                  }`}
                >
                  <span className="text-lg">{menu.icon}</span>
                  {menu.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* USER PROFILE */}
        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center font-bold text-purple-700 shrink-0">
              {avatar}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate">
                {user.name || "Pengguna"}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {role.replaceAll("_", " ")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 text-left transition"
          >
            ↪ Keluar
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 md:ml-64 min-w-0">
        {/* HEADER */}
        <header className="h-20 bg-white border-b border-slate-200 px-5 md:px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-800 truncate">
              {title}
            </h2>
            <p className="text-xs text-slate-400 truncate">
              {description}
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-800">
                {user.name || "Pengguna"}
              </p>
              <p className="text-xs text-slate-400">
                {role.replaceAll("_", " ")}
              </p>
            </div>

            <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              {avatar}
            </div>
          </div>
        </header>

        {/* MOBILE NAVIGATION */}
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 overflow-x-auto">
          <div className="flex gap-2 w-max">
            {menus.map((menu) => (
              <Link
                key={menu.href}
                href={menu.href}
                className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  isActive(menu.href)
                    ? "bg-purple-600 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {menu.label}
              </Link>
            ))}

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-2 rounded-lg text-xs font-semibold bg-red-50 text-red-600"
            >
              Keluar
            </button>
          </div>
        </div>

        {/* PAGE CONTENT */}
        <section className="p-5 md:p-8 max-w-7xl mx-auto">
          <div className="mb-7">
            <h1 className="text-2xl font-bold text-slate-900">
              {title}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {description}
            </p>
          </div>

          {children}
        </section>
      </main>
    </div>
  );
}
