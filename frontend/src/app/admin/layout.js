
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarDays,
  CreditCard,
  Receipt,
  Ticket,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Wallet,
  ShieldCheck,
} from "lucide-react";

const menuSections = [
  {
    title: "Menu Utama",
    items: [
      {
        label: "Dashboard",
        href: "/admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Manajemen",
    icon: Building2,
    items: [
      {
        label: "Manajemen Pengguna",
        href: "/admin/users",
        icon: Users,
      },
      {
        label: "Manajemen EO",
        href: "/admin/organizers",
        icon: Building2,
      },
      {
        label: "Manajemen Event",
        href: "/admin/events",
        icon: CalendarDays,
      },
    ],
  },
  {
    title: "Transaksi",
    icon: Receipt,
    items: [
      {
        label: "Semua Transaksi",
        href: "/admin/transactions",
        icon: Receipt,
      },
      {
        label: "Penarikan Dana Eo",
        href: "/admin/PenarikanDanaEo",
        icon: CreditCard,
      },
      {
        label: "Pendapatan Platform",
        href: "/admin/revenue",
        icon: Wallet,
      },
      {
        label: "E-Tiket",
        href: "/admin/tickets",
        icon: Ticket,
      },
    ],
  },
  {
    title: "Sistem",
    icon: Settings,
    items: [
      {
        label: "Laporan",
        href: "/admin/reports",
        icon: ChartNoAxesCombined,
      },
      {
        label: "Pengaturan",
        href: "/admin/settings",
        icon: Settings,
      },
    ],
  },
];

function getInitial(name) {
  return name?.trim()?.charAt(0)?.toUpperCase() || "A";
}

function getStoredUser() {
  if (typeof window === "undefined") return null;

  const storedUser = localStorage.getItem("user");

  if (!storedUser) return null;

  try {
    return JSON.parse(storedUser);
  } catch {
    return null;
  }
}

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const [user, setUser] = useState(null);

  // Ambil informasi user dari localStorage.
  useEffect(() => {
    setUser(getStoredUser());
  }, []);

  // Tutup sidebar mobile ketika halaman berpindah.
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  // Buka otomatis grup menu sesuai halaman yang sedang aktif.
  useEffect(() => {
    const activeGroups = {};

    menuSections.forEach((section) => {
      if (section.items.length > 1) {
        activeGroups[section.title] = section.items.some(
          (item) =>
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`)
        );
      }
    });

    setOpenGroups((previous) => ({
      ...previous,
      ...activeGroups,
    }));
  }, [pathname]);

  const isActive = (href) => {
    if (href === "/admin") {
      return pathname === "/admin";
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  };

  const toggleGroup = (title) => {
    setOpenGroups((previous) => ({
      ...previous,
      [title]: !previous[title],
    }));
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("tixora_token");
    localStorage.removeItem("user");

    router.replace("/login");
  };

  const displayName =
    user?.name ||
    user?.full_name ||
    user?.username ||
    "Administrator";

  const displayEmail =
    user?.email ||
    "admin@ticketTixora.com";

  return (
    <div className="flex h-screen overflow-hidden bg-[#F4F7FB] text-[#172033]">
      <style jsx global>{`
        .admin-scrollbar::-webkit-scrollbar {
          width: 5px;
        }

        .admin-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }

        .admin-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(148, 163, 184, 0.25);
          border-radius: 20px;
        }

        .admin-scrollbar:hover::-webkit-scrollbar-thumb {
          background: rgba(103, 232, 249, 0.45);
        }
      `}</style>

      {/* OVERLAY MOBILE */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#0B1120]/70 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#0B1120] transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-[#4F8CFF]/20" />

        {/* LOGO */}
        <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-white/[0.06] px-5">
          <Link
            href="/admin"
            className="group flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#4F8CFF] text-lg font-extrabold text-white shadow-lg shadow-blue-500/30 transition-transform group-hover:scale-105">
              T
            </div>

            <div className="leading-tight">
              <p className="text-base font-bold tracking-wide text-white">
                Tixora
              </p>

              <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-[#67E8F9]">
                Admin Control
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup menu"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* NAVIGATION */}
        <nav className="admin-scrollbar flex-1 overflow-y-auto overflow-x-hidden px-3 py-6">
          {menuSections.map((section) => {
            const hasSubmenu = section.items.length > 1;
            const isOpen = openGroups[section.title] ?? false;
            const SectionIcon = section.icon;

            return (
              <div key={section.title} className="mb-5">
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  {section.title}
                </p>

                {hasSubmenu ? (
                  <>
                    <button
                      type="button"
                      onClick={() => toggleGroup(section.title)}
                      aria-expanded={isOpen}
                      className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${
                        isOpen
                          ? "text-white"
                          : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                      }`}
                    >
                      <SectionIcon
                        size={18}
                        className={
                          isOpen
                            ? "text-[#67E8F9]"
                            : "text-slate-500 transition group-hover:text-[#67E8F9]"
                        }
                      />

                      <span className="flex-1 text-left">
                        {section.title}
                      </span>

                      <ChevronDown
                        size={15}
                        className={`transition-transform duration-300 ${
                          isOpen
                            ? "rotate-180 text-[#67E8F9]"
                            : "text-slate-500"
                        }`}
                      />
                    </button>

                    {/* SUBMENU */}
                    <div
                      className={`grid transition-all duration-300 ease-in-out ${
                        isOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="ml-[22px] mt-1 space-y-1 border-l border-[#4F8CFF]/20 pb-1 pl-3">
                          {section.items.map((item) => {
                            const Icon = item.icon;
                            const active = isActive(item.href);

                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                aria-current={active ? "page" : undefined}
                                className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all ${
                                  active
                                    ? "bg-[#4F8CFF]/10 text-[#67E8F9]"
                                    : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                                }`}
                              >
                                {active && (
                                  <span className="absolute -left-[13px] top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-[#67E8F9]" />
                                )}

                                <Icon
                                  size={16}
                                  className={
                                    active
                                      ? "text-[#67E8F9]"
                                      : "text-slate-500 transition group-hover:text-[#67E8F9]"
                                  }
                                />

                                <span className="flex-1 truncate">
                                  {item.label}
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  section.items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`group relative flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold transition-all ${
                          active
                            ? "bg-gradient-to-r from-[#4F8CFF] to-[#2763CE] text-white shadow-lg shadow-blue-900/30"
                            : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                        }`}
                      >
                        <Icon
                          size={18}
                          className={
                            active
                              ? "text-white"
                              : "text-slate-500 transition group-hover:text-[#67E8F9]"
                          }
                        />

                        <span className="flex-1">
                          {item.label}
                        </span>
                      </Link>
                    );
                  })
                )}
              </div>
            );
          })}
        </nav>

        {/* SIDEBAR FOOTER */}
        <div className="shrink-0 border-t border-white/[0.06] p-3">
          <div className="mb-2 flex items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1E3150] text-sm font-bold text-[#67E8F9]">
              <ShieldCheck size={18} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                Administrator
              </p>

              <p className="mt-0.5 text-[10px] text-slate-500">
                Hak akses pengelola
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut
              size={18}
              className="transition-transform group-hover:-translate-x-1"
            />
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* TOP NAVBAR */}
        <header className="z-30 flex h-[72px] shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-4 shadow-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 lg:hidden"
            >
              <Menu size={19} />
            </button>

            <div className="min-w-0">
              <p className="truncate text-[10px] font-medium text-slate-400">
                Tixora / Administration
              </p>

              <p className="mt-1 truncate text-sm font-bold text-[#172B45]">
                Platform Management
              </p>
            </div>
          </div>

          <div className="ml-3 flex shrink-0 items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-[180px] truncate text-sm font-bold text-[#172B45]">
                {displayName}
              </p>

              <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-slate-500">
                {displayEmail}
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F8CFF] to-[#2763CE] text-sm font-bold text-white shadow-md shadow-blue-500/20 ring-2 ring-white">
              {getInitial(displayName)}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="admin-scrollbar flex-1 overflow-y-auto bg-[#F4F7FB] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
