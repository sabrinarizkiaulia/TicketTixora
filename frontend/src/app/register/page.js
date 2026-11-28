"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isExiting, setIsExiting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleNavigateToLogin = () => {
    if (isExiting) return;
    setIsExiting(true);
    setTimeout(() => router.push("/login"), 650);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError("Semua data wajib diisi.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Konfirmasi password tidak sesuai.");
      return;
    }

    try {
      setLoading(true);

      const result = await authApi.register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      const hasSession =
        Boolean(result.token || result.data?.token) &&
        Boolean(result.user || result.data?.user);

      setIsExiting(true);

      setTimeout(() => {
        router.push(hasSession ? "/dashboard" : "/login");
      }, 650);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Registrasi gagal. Silakan coba kembali."
      );
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="animated-background">
        <div className="bg-orb orb-1" />
        <div className="bg-orb orb-2" />
        <div className="bg-orb orb-3" />

        {Array.from({ length: 16 }, (_, i) => (
          <div key={i} className={`bubble bubble-${i + 1}`} />
        ))}
      </div>

      <div className={`auth-container ${isExiting ? "is-exiting" : ""}`}>
        <section className="form-panel">
          <div className="form-content">
            <div className="mobile-brand">
              <span className="brand-symbol">T</span>
              <span>TIXORA</span>
            </div>

            <div className="form-heading">
              <span className="heading-label">CREATE YOUR ACCOUNT</span>
              <h1>Buat Akun Baru</h1>
              <p>
                Bergabung dengan Tixora dan temukan pengalaman konser
                yang lebih mudah.
              </p>
            </div>

            {error && <div className="error-message">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="input-group">
                <label htmlFor="name">Nama Lengkap</label>
                <div className="input-wrapper">
                  <svg viewBox="0 0 24 24" fill="none" className="input-icon">
                    <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M4 20C4 16.7 7.1 14 12 14C16.9 14 20 16.7 20 20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="Masukkan nama lengkap"
                    value={form.name}
                    onChange={handleChange}
                    autoComplete="name"
                  />
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="email">Email</label>
                <div className="input-wrapper">
                  <svg viewBox="0 0 24 24" fill="none" className="input-icon">
                    <path d="M4 5H20C21.1 5 22 5.9 22 7V17C22 18.1 21.1 19 20 19H4C2.9 19 2 18.1 2 17V7C2 5.9 2.9 5 4 5Z" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M22 7L12 13L2 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="Masukkan email kamu"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="password">Password</label>
                <div className="input-wrapper">
                  <svg viewBox="0 0 24 24" fill="none" className="input-icon">
                    <rect x="4" y="10" width="16" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M8 10V7A4 4 0 0 1 16 7V10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Minimal 8 karakter"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Sembunyikan" : "Lihat"}
                  </button>
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="confirmPassword">Konfirmasi Password</label>
                <div className="input-wrapper">
                  <svg viewBox="0 0 24 24" fill="none" className="input-icon">
                    <rect x="4" y="10" width="16" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M8 10V7A4 4 0 0 1 16 7V10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Ulangi password kamu"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? "Sembunyikan" : "Lihat"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="submit-button"
                disabled={loading || isExiting}
              >
                <span>{loading ? "Memproses..." : "Daftar Sekarang"}</span>
                {!loading && (
                  <svg viewBox="0 0 24 24" fill="none" className="button-arrow">
                    <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            </form>

            <div className="form-bottom">
              <p>
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={handleNavigateToLogin}
                  disabled={isExiting}
                  className="text-link"
                >
                  Masuk
                </button>
              </p>
            </div>

            <div className="form-copyright">
              © 2026 Tixora. All rights reserved.
            </div>
          </div>
        </section>

        <section className="visual-panel">
          <img
            src="https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=1000&auto=format&fit=crop"
            alt="Suasana konser musik"
            className="visual-image"
          />
          <div className="visual-overlay" />
          <div className="visual-content">
            <div className="visual-brand">
              <span className="brand-symbol">T</span>
              <span>TIXORA</span>
            </div>

            <div className="visual-text">
              <span className="visual-label">YOUR NEXT EXPERIENCE</span>
              <h2>
                Mulai Perjalanan
                <br />
                Musikmu.
              </h2>
              <p>
                Satu tempat untuk menemukan konser favorit, mengamankan
                tiket, dan menciptakan momen yang berarti.
              </p>
            </div>

            <div className="visual-footer">
              <span className="footer-line" />
              <span>Make memories through music.</span>
            </div>
          </div>
        </section>
      </div>

      <style jsx>{`
        * { box-sizing: border-box; }

        .auth-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 35px;
          background: transparent;
          position: relative;
          overflow: hidden;
          isolation: isolate;
          font-family: Arial, Helvetica, sans-serif;
        }

        .animated-background {
          position: fixed;
          inset: 0;
          overflow: hidden;
          pointer-events: none;
          z-index: -1;
          background:
            radial-gradient(ellipse at 15% 15%, rgba(173,135,214,.12), transparent 45%),
            radial-gradient(ellipse at 85% 85%, rgba(113,54,165,.1), transparent 45%),
            #f7f6fa;
        }

        .bg-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          opacity: .5;
          animation: orbMove 18s ease-in-out infinite alternate;
          will-change: transform;
        }

        .orb-1 { width: 350px; height: 350px; background: #d9c5ef; top: -100px; left: -80px; }
        .orb-2 { width: 400px; height: 400px; background: #e8d8f7; bottom: -150px; right: -100px; animation-delay: -6s; }
        .orb-3 { width: 250px; height: 250px; background: #c9b2e4; top: 50%; left: 60%; animation-delay: -11s; }

        .bubble {
          position: absolute;
          border-radius: 50%;
          border: 1px solid rgba(113,54,165,.25);
          background: linear-gradient(135deg, rgba(113,54,165,.3), rgba(92,45,137,.06));
          box-shadow: inset 0 0 18px rgba(113,54,165,.12);
          animation: bubbleDown linear infinite;
          will-change: transform, opacity;
        }

        .bubble-1 { width:65px;height:65px;left:5%;top:-80px;animation-duration:22s; }
        .bubble-2 { width:25px;height:25px;left:12%;top:-40px;animation-duration:16s;animation-delay:-7s; }
        .bubble-3 { width:100px;height:100px;left:22%;top:-120px;animation-duration:28s;animation-delay:-12s; }
        .bubble-4 { width:45px;height:45px;left:30%;top:-60px;animation-duration:19s;animation-delay:-4s; }
        .bubble-5 { width:80px;height:80px;left:40%;top:-100px;animation-duration:25s;animation-delay:-15s; }
        .bubble-6 { width:22px;height:22px;left:48%;top:-35px;animation-duration:17s;animation-delay:-8s; }
        .bubble-7 { width:50px;height:50px;left:55%;top:-70px;animation-duration:23s;animation-delay:-10s; }
        .bubble-8 { width:35px;height:35px;left:62%;top:-50px;animation-duration:18s;animation-delay:-5s; }
        .bubble-9 { width:70px;height:70px;left:70%;top:-90px;animation-duration:26s;animation-delay:-17s; }
        .bubble-10 { width:30px;height:30px;left:78%;top:-45px;animation-duration:15s;animation-delay:-9s; }
        .bubble-11 { width:90px;height:90px;left:85%;top:-110px;animation-duration:29s;animation-delay:-20s; }
        .bubble-12 { width:40px;height:40px;left:92%;top:-55px;animation-duration:20s;animation-delay:-3s; }
        .bubble-13 { width:55px;height:55px;left:15%;top:-75px;animation-duration:24s;animation-delay:-14s; }
        .bubble-14 { width:28px;height:28px;left:35%;top:-42px;animation-duration:17s;animation-delay:-11s; }
        .bubble-15 { width:75px;height:75px;left:65%;top:-95px;animation-duration:27s;animation-delay:-18s; }
        .bubble-16 { width:38px;height:38px;left:88%;top:-52px;animation-duration:19s;animation-delay:-6s; }

        @keyframes bubbleDown {
          0% { transform: translate3d(0,0,0) scale(.85); opacity:0; }
          12% { opacity:.45; }
          25% { transform: translate3d(-18px,25vh,0) scale(.95); opacity:.55; }
          50% { transform: translate3d(12px,55vh,0) scale(1); opacity:.45; }
          75% { transform: translate3d(-22px,85vh,0) scale(1.05); opacity:.3; }
          100% { transform: translate3d(8px,115vh,0) scale(1.1); opacity:0; }
        }

        @keyframes orbMove {
          0% { transform: translate3d(0,0,0) scale(1); }
          50% { transform: translate3d(20px,-15px,0) scale(1.08); }
          100% { transform: translate3d(-15px,20px,0) scale(1.12); }
        }

        .auth-container {
          width: 100%;
          max-width: 1050px;
          height: 680px;
          background: #fff;
          border-radius: 28px;
          overflow: hidden;
          position: relative;
          box-shadow: 0 25px 80px rgba(39,23,57,.11);
          z-index: 2;
        }

        .visual-panel {
          position: absolute;
          top: 0;
          right: 0;
          width: 50%;
          height: 100%;
          overflow: hidden;
          z-index: 2;
          transition: transform 650ms cubic-bezier(.77,0,.175,1);
          will-change: transform;
        }

        .visual-image { position:absolute;width:100%;height:100%;inset:0;object-fit:cover; }
        .visual-overlay {
          position:absolute;inset:0;
          background:linear-gradient(180deg,rgba(28,15,40,.25) 0%,rgba(28,15,40,.35) 35%,rgba(28,15,40,.92) 100%);
        }

        .visual-content {
          position:relative;height:100%;padding:42px;
          display:flex;flex-direction:column;justify-content:space-between;color:white;
        }

        .visual-brand,.mobile-brand {
          display:flex;align-items:center;gap:12px;font-weight:700;
          letter-spacing:2px;font-size:15px;
        }

        .brand-symbol {
          width:38px;height:38px;display:flex;align-items:center;justify-content:center;
          border-radius:12px;background:white;color:#7136a5;font-size:21px;
          font-weight:800;letter-spacing:0;
        }

        .visual-text { max-width:390px;margin-bottom:20px; }
        .visual-label { display:block;font-size:10px;font-weight:700;letter-spacing:3px;color:#d5b7f2;margin-bottom:18px; }
        .visual-text h2 { font-size:38px;line-height:1.2;font-weight:700;letter-spacing:-1px;margin:0 0 18px; }
        .visual-text p { font-size:14px;line-height:1.8;color:rgba(255,255,255,.78);max-width:340px;margin:0; }
        .visual-footer { display:flex;align-items:center;gap:12px;font-size:11px;color:rgba(255,255,255,.65); }
        .footer-line { width:32px;height:1px;background:#b78bdc; }

        .form-panel {
          position:absolute;top:0;left:0;width:50%;height:100%;padding:40px 48px;
          display:flex;justify-content:center;align-items:center;background:#fff;
          transition:transform 650ms cubic-bezier(.77,0,.175,1);will-change:transform;
        }

        .form-content { width:100%;max-width:360px; }
        .mobile-brand { display:none;color:#241332;margin-bottom:25px; }
        .form-heading { margin-bottom:26px; }
        .heading-label { color:#8b61b5;font-size:10px;font-weight:700;letter-spacing:2.5px; }
        .form-heading h1 { font-size:30px;font-weight:700;letter-spacing:-1px;color:#241332;margin:12px 0; }
        .form-heading p { font-size:12px;line-height:1.7;color:#858092;margin:0; }

        .error-message { background:#fff1f1;border:1px solid #ffd8d8;color:#b83c3c;border-radius:10px;padding:12px 14px;font-size:12px;margin-bottom:16px; }
        .input-group { margin-bottom:16px; }
        .input-group label { display:block;color:#33263f;font-size:12px;font-weight:600;margin-bottom:8px; }

        .input-wrapper {
          height:48px;width:100%;display:flex;align-items:center;gap:10px;
          border:1px solid #e8e4ee;border-radius:11px;padding:0 13px;background:#fff;transition:.2s ease;
        }

        .input-wrapper:focus-within { border-color:#8d5bb8;box-shadow:0 0 0 3px rgba(141,91,184,.09); }
        .input-icon { width:17px;height:17px;color:#a19aaf;flex-shrink:0; }
        .input-wrapper input { flex:1;width:100%;min-width:0;border:none;outline:none;background:transparent;font-size:12px;color:#241332;font-family:inherit; }
        .input-wrapper input::placeholder { color:#b0aabb; }

        .password-toggle { border:none;background:transparent;color:#8b61b5;font-size:10px;font-weight:600;cursor:pointer;white-space:nowrap;padding:4px; }

        .submit-button {
          width:100%;height:49px;border:none;border-radius:11px;background:#7136a5;color:#fff;
          display:flex;align-items:center;justify-content:center;gap:12px;font-size:12px;font-weight:600;
          font-family:inherit;cursor:pointer;transition:.25s ease;margin-top:8px;
        }

        .submit-button:hover { background:#5c2d89;transform:translateY(-1px);box-shadow:0 8px 20px rgba(113,54,165,.2); }
        .submit-button:disabled { opacity:.65;cursor:not-allowed;transform:none; }
        .button-arrow { width:17px;height:17px; }

        .form-bottom { text-align:center;margin-top:22px; }
        .form-bottom p { font-size:11px;color:#858092;margin:0; }
        .text-link { color:#7136a5;font-weight:700;border:none;background:transparent;cursor:pointer;font-size:11px;font-family:inherit;padding:0; }
        .text-link:hover { color:#51277d;text-decoration:underline; }
        .text-link:disabled { cursor:not-allowed; }
        .form-copyright { text-align:center;color:#b0aabb;font-size:10px;margin-top:30px; }

        .auth-container.is-exiting .visual-panel { transform:translateX(-100%); }
        .auth-container.is-exiting .form-panel { transform:translateX(100%); }

        @media(max-width:860px) {
          .auth-page { padding:20px; }
          .auth-container { max-width:500px;height:auto;min-height:800px;border-radius:24px; }
          .visual-panel { position:relative;width:100%;height:260px;right:auto;top:auto; }
          .visual-content { padding:25px; }
          .visual-text { margin-bottom:0; }
          .visual-label { margin-bottom:10px; }
          .visual-text h2 { font-size:27px;margin-bottom:10px; }
          .visual-text p { font-size:12px;line-height:1.5; }
          .visual-footer { display:none; }
          .form-panel { position:relative;width:100%;height:auto;min-height:540px;left:auto;padding:38px 30px; }
          .form-content { max-width:420px; }
          .mobile-brand { display:flex; }
          .form-heading h1 { font-size:27px; }
          .form-copyright { margin-top:28px; }
          .auth-container.is-exiting .visual-panel { transform:translateX(-100%); }
          .auth-container.is-exiting .form-panel { transform:translateX(100%); }
        }

        @media(max-width:480px) {
          .auth-page { padding:12px; }
          .auth-container { min-height:780px;border-radius:18px; }
          .visual-panel { height:235px; }
          .visual-content { padding:22px; }
          .visual-text h2 { font-size:24px; }
          .form-panel { padding:28px 22px; }
          .form-heading { margin-bottom:22px; }
          .form-heading h1 { font-size:25px; }
          .input-group { margin-bottom:14px; }
        }

        @media(prefers-reduced-motion:reduce) {
          .bubble,.bg-orb { animation:none !important; }
        }
      `}</style>
    </main>
  );
}