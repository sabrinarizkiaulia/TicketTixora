
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Compass,
  ClipboardList,
  Ticket,
  LogOut,
  Music2,
  X,
  Menu,
} from "lucide-react";
import { useState } from "react";
import { authApi } from "@/lib/api";

export default function CustomerSidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const menus = [
    {
      label: "Dashboard",
      href: "/customer",
      icon: LayoutDashboard,
    },
    {
      label: "Jelajahi Event",
      href: "/customer#events",
      icon: Compass,
    },
    {
      label: "Pesanan Saya",
      href: "/customer/orders",
      icon: ClipboardList,
    },
    {
      label: "Tiket Saya",
      href: "/customer/tickets",
      icon: Ticket,
    },
  ];

  const isActive = (href) => {
    if (href === "/customer") {
      return pathname === "/customer";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-4 z-50 rounded-xl border border-slate-200 bg-white p-3 text-slate-700 shadow-lg lg:hidden"
        aria-label="Buka menu"
      >
        <Menu size={21} />
      </button>

      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[82px] items-center justify-between border-b border-slate-100 px-6">
          <Link
            href="/customer"
            className="flex items-center gap-3"
            onClick={() => setMobileOpen(false)}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Music2 size={22} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Tixora
              </h1>
              <p className="text-[11px] text-slate-400">
                Concert Ticket Platform
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Tutup menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-5 pt-8">
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Menu Utama
          </p>

          <nav className="space-y-2">
            {menus.map((menu) => {
              const Icon = menu.icon;
              const active = isActive(menu.href);

              return (
                <Link
                  key={menu.label}
                  href={menu.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    active
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-600 hover:bg-slate-50 hover:text-blue-600"
                  }`}
                >
                  <Icon size={19} />
                  <span>{menu.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-5">
          <div className="mb-4 rounded-2xl bg-slate-50 p-4">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <Ticket size={18} />
            </div>

            <p className="text-sm font-semibold text-slate-800">
              Siap nonton konser?
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Temukan event favoritmu dan pesan tiket sekarang.
            </p>

            <Link
              href="/customer#events"
              onClick={() => setMobileOpen(false)}
              className="mt-3 inline-flex text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Cari event →
            </Link>
          </div>

          <button
            type="button"
            onClick={() => authApi.logout()}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-500 transition hover:bg-red-50"
          >
            <LogOut size={19} />
            Keluar
          </button>
        </div>
      </aside>
    </>
  );
}
