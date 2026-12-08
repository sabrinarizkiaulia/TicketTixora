"use client";

import { useEffect, useState } from "react";
import { Search, User as UserIcon, Mail, Shield, ToggleLeft, ToggleRight } from "lucide-react";
import { apiRequest } from "@/lib/api";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("SEMUA");
  const [processing, setProcessing] = useState(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      // Endpoint dari admin.routes.js: /admin/customer
      const res = await apiRequest(`/admin/customer?search=${search}&role=${roleFilter}`);
      if (res.success) setUsers(res.data || res.users);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchUsers();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [search, roleFilter]);

  const handleUpdateStatus = async (id, currentStatus) => {
    if (!confirm(`Yakin ingin ${currentStatus ? 'menonaktifkan' : 'mengaktifkan'} akun ini?`)) return;
    setProcessing(id);
    try {
      await apiRequest(`/admin/customer/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !currentStatus }),
      });
      fetchUsers();
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-black text-[#172033]">Manajemen Pengguna</h1>
        <p className="text-sm text-slate-500 mt-1">Kelola semua akun yang terdaftar (Customer, EO, Admin).</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center gap-3 border-b border-slate-100 p-4">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input type="text" placeholder="Cari nama / email..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-[#4F8CFF]" />
          </div>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="w-full sm:w-auto rounded-xl border border-slate-200 bg-slate-50 py-2 px-4 text-sm outline-none focus:border-[#4F8CFF]">
            <option value="SEMUA">Semua Role</option>
            <option value="USER">Customer (USER)</option>
            <option value="EO">Event Organizer (EO)</option>
            <option value="ADMIN">Administrator</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Memuat data...</div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-slate-500">Tidak ada pengguna ditemukan.</div>
          ) : (
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-bold">Pengguna</th>
                  <th className="px-6 py-4 font-bold">Role</th>
                  <th className="px-6 py-4 font-bold">Status</th>
                  <th className="px-6 py-4 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500"><UserIcon size={16} /></div>
                        <div>
                          <p className="font-bold text-[#172033]">{u.name}</p>
                          <p className="text-xs text-slate-500 flex items-center gap-1"><Mail size={12}/> {u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 
                        u.role === 'EO' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {u.role === 'ADMIN' && <Shield size={10} />} {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${u.is_active ? 'text-emerald-600' : 'text-red-600'}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${u.is_active ? 'bg-emerald-600' : 'bg-red-600'}`} />
                        {u.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => handleUpdateStatus(u.id, u.is_active)}
                        disabled={processing === u.id}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                          u.is_active ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                        }`}
                      >
                        {u.is_active ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                        {u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}