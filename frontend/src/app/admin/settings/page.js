'use client';

import React, { useState, useRef } from 'react';
import { 
  User, 
  Shield, 
  Bell, 
  Save, 
  Image as ImageIcon,
  Lock,
  Mail,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Phone,
  Camera
} from 'lucide-react';

export default function PengaturanPage() {
  const [activeTab, setActiveTab] = useState('profil');
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(null);
  
  // Ref untuk input file yang disembunyikan
  const fileInputRef = useRef(null);

  // 1. STATE TERPUSAT UNTUK SEMUA FORM
  const [formData, setFormData] = useState({
    nama: 'Administrator',
    email: 'admin@tickettixora.com',
    telepon: '+62 812 3456 7890',
    role: 'Super Admin',
    
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    is2FAEnabled: false,
    
    notifTransaksi: true,
    notifPeringatan: true,
    notifLaporan: false,
    
    platformName: 'Tixora',
    primaryColor: '#059669',
    
    // State BARU untuk menyimpan gambar profil (base64/URL)
    fotoProfil: null
  });

  // Fungsi menangani perubahan input biasa
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Fungsi BARU: Menangani saat user memilih file foto dari komputernya
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validasi ukuran (maksimal 2MB)
      if (file.size > 2 * 1024 * 1024) {
        showToast('error', 'Ukuran foto maksimal 2MB!');
        return;
      }
      
      // Membaca file dan mengubahnya menjadi URL sementara (Base64)
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, fotoProfil: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Fungsi untuk memicu klik pada input file yang tersembunyi
  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  // Fungsi Simpan dengan Validasi
  const handleSave = (e) => {
    if (e) e.preventDefault();
    
    if (activeTab === 'keamanan' && (formData.newPassword || formData.confirmPassword)) {
      if (formData.newPassword !== formData.confirmPassword) {
        showToast('error', 'Password baru dan konfirmasi tidak cocok!');
        return;
      }
      if (formData.newPassword.length < 6) {
        showToast('error', 'Password minimal 6 karakter.');
        return;
      }
    }

    setIsSaving(true);
    
    setTimeout(() => {
      setIsSaving(false);
      showToast('success', `Pengaturan ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} berhasil disimpan!`);
      
      if (activeTab === 'keamanan') {
        setFormData(prev => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
      }
    }, 1500);
  };

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <div className="p-4 md:p-8 bg-gray-50 min-h-screen relative">
      
      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-lg shadow-lg border text-white animate-fadeIn ${toast.type === 'success' ? 'bg-emerald-600 border-emerald-700' : 'bg-red-500 border-red-600'}`}>
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <span className="font-medium">{toast.message}</span>
        </div>
      )}

      {/* Header Halaman */}
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <div className="text-sm text-gray-500 mb-2 flex items-center gap-2 font-medium">
            <span className="text-emerald-600">SISTEM</span> 
            <span>{'>'}</span> 
            <span>PENGATURAN</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Pengaturan Platform</h1>
          <p className="text-gray-500 mt-1">Kelola konfigurasi akun, keamanan, dan preferensi sistem Tixora.</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-lg font-medium transition-all shadow-md shadow-emerald-600/20 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
          {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Pengaturan (Tab) */}
        <div className="w-full lg:w-64 flex-shrink-0">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden sticky top-8">
            <nav className="flex flex-col">
              {[
                { id: 'profil', icon: User, label: 'Profil Admin' },
                { id: 'keamanan', icon: Shield, label: 'Keamanan' },
                { id: 'notifikasi', icon: Bell, label: 'Notifikasi' },
                { id: 'tampilan', icon: ImageIcon, label: 'Tampilan & Branding' },
              ].map((tab) => (
                <button 
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-6 py-4 text-sm text-left transition-all ${
                    activeTab === tab.id 
                      ? 'bg-blue-50 text-blue-700 border-r-4 border-blue-600 font-semibold' 
                      : 'text-gray-600 hover:bg-gray-50 border-r-4 border-transparent'
                  }`}
                >
                  <tab.icon size={18} className={activeTab === tab.id ? 'text-blue-600' : 'text-gray-400'} /> 
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Konten Pengaturan */}
        <div className="flex-1">
          <form onSubmit={handleSave} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 md:p-8 min-h-[500px]">
            
            {/* TAB PROFIL */}
            {activeTab === 'profil' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="border-b pb-4">
                  <h2 className="text-xl font-bold text-gray-800">Informasi Profil</h2>
                  <p className="text-sm text-gray-500 mt-1">Perbarui data diri dan informasi kontak Anda.</p>
                </div>
                
                <div className="flex items-center gap-6 pb-6">
                  
                  {/* AVATAR / FOTO PROFIL YANG BISA DIUBAH */}
                  <div className="relative group">
                    <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg overflow-hidden border-4 border-white ring-2 ring-gray-100">
                      {formData.fotoProfil ? (
                        <img src={formData.fotoProfil} alt="Foto Profil" className="w-full h-full object-cover" />
                      ) : (
                        formData.nama.charAt(0)
                      )}
                    </div>
                    {/* Overlay Klik untuk Ubah */}
                    <div 
                      onClick={triggerFileInput}
                      className="absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity border-4 border-white"
                    >
                      <Camera size={20} className="text-white mb-1" />
                      <span className="text-white text-[10px] font-medium">Ubah</span>
                    </div>
                  </div>

                  <div>
                    {/* Input File Tersembunyi */}
                    <input 
                      type="file" 
                      accept="image/png, image/jpeg, image/jpg" 
                      ref={fileInputRef} 
                      onChange={handleImageChange} 
                      className="hidden" 
                    />
                    
                    <button 
                      type="button" 
                      onClick={triggerFileInput}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors text-gray-700"
                    >
                      Pilih Foto Profil
                    </button>
                    <p className="text-xs text-gray-500 mt-2">Format yang didukung: JPG, PNG. Maksimal 2MB.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nama Lengkap</label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 text-gray-400" size={18} />
                      <input 
                        type="text" 
                        name="nama"
                        value={formData.nama}
                        onChange={handleChange}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Alamat Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 text-gray-400" size={18} />
                      <input 
                        type="email" 
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nomor Telepon</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 text-gray-400" size={18} />
                      <input 
                        type="tel" 
                        name="telepon"
                        value={formData.telepon}
                        onChange={handleChange}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Peran (Role)</label>
                    <input 
                      type="text" 
                      value={formData.role}
                      disabled 
                      className="w-full px-4 py-2.5 border border-gray-200 bg-gray-50 rounded-lg text-gray-500 cursor-not-allowed font-medium" 
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB KEAMANAN */}
            {activeTab === 'keamanan' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="border-b pb-4">
                  <h2 className="text-xl font-bold text-gray-800">Keamanan Akun</h2>
                  <p className="text-sm text-gray-500 mt-1">Pastikan akun Anda menggunakan password yang kuat.</p>
                </div>
                
                <div className="space-y-4 max-w-md">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Password Saat Ini</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
                      <input 
                        type="password" 
                        name="currentPassword"
                        value={formData.currentPassword}
                        onChange={handleChange}
                        placeholder="••••••••" 
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Password Baru</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
                      <input 
                        type="password" 
                        name="newPassword"
                        value={formData.newPassword}
                        onChange={handleChange}
                        placeholder="Minimal 6 karakter" 
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Konfirmasi Password Baru</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
                      <input 
                        type="password" 
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="Ketik ulang password baru" 
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t mt-6">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div>
                      <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                        Autentikasi 2 Faktor (2FA)
                        {formData.is2FAEnabled && <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">Aktif</span>}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">Tambahkan lapisan keamanan ekstra saat login.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        name="is2FAEnabled"
                        checked={formData.is2FAEnabled}
                        onChange={handleChange}
                        className="sr-only peer" 
                      />
                      <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* TAB NOTIFIKASI */}
            {activeTab === 'notifikasi' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="border-b pb-4">
                  <h2 className="text-xl font-bold text-gray-800">Preferensi Notifikasi</h2>
                  <p className="text-sm text-gray-500 mt-1">Atur notifikasi apa saja yang ingin Anda terima.</p>
                </div>
                <div className="space-y-3">
                  {[
                    { name: 'notifTransaksi', title: 'Email Notifikasi Transaksi', desc: 'Dapatkan email setiap ada pembelian tiket baru.' },
                    { name: 'notifPeringatan', title: 'Peringatan Sistem', desc: 'Notifikasi jika ada aktivitas mencurigakan di platform.' },
                    { name: 'notifLaporan', title: 'Laporan Mingguan', desc: 'Ringkasan performa penjualan tiket setiap hari Senin.' },
                  ].map((item) => (
                    <div key={item.name} className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                      <div>
                        <p className="font-medium text-gray-800">{item.title}</p>
                        <p className="text-sm text-gray-500 mt-0.5">{item.desc}</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer ml-4">
                        <input 
                          type="checkbox" 
                          name={item.name}
                          checked={formData[item.name]}
                          onChange={handleChange}
                          className="sr-only peer" 
                        />
                        <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB TAMPILAN */}
            {activeTab === 'tampilan' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="border-b pb-4">
                  <h2 className="text-xl font-bold text-gray-800">Tampilan & Branding</h2>
                  <p className="text-sm text-gray-500 mt-1">Kustomisasi identitas visual platform Anda.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nama Platform</label>
                    <input 
                      type="text" 
                      name="platformName"
                      value={formData.platformName}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Warna Utama (Hex)</label>
                    <div className="flex gap-2">
                      <div className="relative">
                        <input 
                          type="color" 
                          name="primaryColor"
                          value={formData.primaryColor}
                          onChange={handleChange}
                          className="h-11 w-14 rounded-lg border border-gray-300 cursor-pointer p-1" 
                        />
                      </div>
                      <input 
                        type="text" 
                        name="primaryColor"
                        value={formData.primaryColor}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-mono uppercase" 
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-2">Preview: <span style={{ color: formData.primaryColor }} className="font-bold">Teks Contoh Warna</span></p>
                  </div>
                </div>
              </div>
            )}

          </form>
        </div>
      </div>
    </div>
  );
}