"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { resetPasswordAction } from "../actions/auth";
import ThemeToggle from "../components/ThemeToggle";

export default function LupaPasswordPage() {
  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
    {}
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="login-page">
      <div className="login-container">
        {/* BAGIAN KIRI */}
        <div className="login-info">
          <Link href="/" className="login-logo">
            Edu<span>Class</span>
          </Link>

          <div className="login-info-content">
            <p className="login-label">PEMULIHAN AKUN</p>

            <h1>
              Atur Ulang
              <br />
              Password Anda
            </h1>

            <p>
              Verifikasi identitas login dan nama lengkap Anda untuk membuat
              password baru yang aman.
            </p>
          </div>

          <div className="login-info-footer">© 2026 Edu Class</div>
        </div>

        {/* BAGIAN KANAN */}
        <div className="login-box">
          <div className="login-box-topbar">
            <ThemeToggle />
          </div>

          <div className="login-header">
            <h2>Lupa Password</h2>
            <p>
              Masukkan data akun Anda untuk mengganti password baru
            </p>
          </div>

          {state.success ? (
            <div className="login-reset-success-box">
              <div className="login-alert login-alert-success" role="status">
                {state.success}
              </div>

              <Link href="/login" className="login-submit login-submit-link">
                Kembali ke Halaman Login
              </Link>
            </div>
          ) : (
            <form className="login-form" action={formAction}>
              <div className="form-group">
                <label htmlFor="identifier">Identitas Login</label>
                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  placeholder="Masukkan NISN, email, NIP, atau username"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="nama">Nama Lengkap Terdaftar</label>
                <input
                  id="nama"
                  name="nama"
                  type="text"
                  placeholder="Masukkan nama lengkap sesuai akun"
                  required
                />
              </div>

              <div className="form-group">
                <div className="login-label-row">
                  <label htmlFor="newPassword">Password Baru</label>
                  <button
                    type="button"
                    className="login-toggle-pass"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? "Sembunyikan" : "Lihat"}
                  </button>
                </div>
                <input
                  id="newPassword"
                  name="newPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimal 6 karakter"
                  minLength={6}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Konfirmasi Password Baru</label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Ulangi password baru"
                  minLength={6}
                  required
                />
              </div>

              {state.error && (
                <div className="login-alert login-alert-error" role="alert">
                  {state.error}
                </div>
              )}

              <button
                type="submit"
                className="login-submit"
                disabled={isPending}
              >
                {isPending ? "Menyimpan..." : "Simpan Password Baru"}
              </button>
            </form>
          )}

          <div className="login-back">
            <Link href="/login">← Kembali ke Login</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
