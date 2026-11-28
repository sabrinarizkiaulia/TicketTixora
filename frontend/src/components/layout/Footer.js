import Link from "next/link";
import { ShieldCheck, CreditCard, Headphones, Camera, MessageCircle, PlayCircle } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-[#ECE5F8] bg-white text-[#554b66]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <h3 className="text-2xl font-extrabold text-purple-700">Tixora.</h3>
            <p className="mt-3 text-sm text-[#695d7e]">Platform pemesanan tiket konser yang mudah, aman, dan terpercaya.</p>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#24133f]">Jelajahi</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/events" className="hover:text-[#35166D]">Semua Konser</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#24133f]">Akun</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/customer" className="hover:text-[#35166D]">Dashboard</Link></li>
              <li><Link href="/login" className="hover:text-[#35166D]">Masuk</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#24133f]">Garansi</h4>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-600" /> 100% Tiket Resmi</div>
              <div className="flex items-center gap-2"><CreditCard size={16} className="text-[#6429c2]" /> Pembayaran Midtrans</div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}