"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import Icon from "./Icon";
import {
  updateProfile,
  type ProfileData,
} from "../actions/profile";
import {
  getEmailPlaceholderByRole,
  validateEmailByRole,
} from "../../lib/emailValidation";

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const MAX_ORIGINAL_BYTES = 2 * 1024 * 1024; // 2 MB
const TARGET_SIZE = 256;

function inisial(nama: string) {
  const bagian = nama.trim().split(/\s+/).filter(Boolean);

  if (bagian.length === 0) {
    return "?";
  }

  if (bagian.length === 1) {
    return bagian[0].slice(0, 2).toUpperCase();
  }

  return (
    bagian[0].charAt(0) + bagian[1].charAt(0)
  ).toUpperCase();
}

function compressProfileImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error("Gagal membaca file gambar."));
    };

    reader.onload = () => {
      const img = new Image();

      img.onerror = () => {
        reject(new Error("File bukan gambar yang valid."));
      };

      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = TARGET_SIZE;
        canvas.height = TARGET_SIZE;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Browser tidak mendukung pemrosesan gambar."));
          return;
        }

        // Center-crop ke persegi agar avatar tidak gepeng
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
        ctx.drawImage(
          img,
          sx,
          sy,
          minSide,
          minSide,
          0,
          0,
          TARGET_SIZE,
          TARGET_SIZE
        );

        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };

      img.src = String(reader.result || "");
    };

    reader.readAsDataURL(file);
  });
}

export default function ProfileForm({
  profil,
}: {
  profil: ProfileData;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [editing, setEditing] = useState(false);
  const [nama, setNama] = useState(profil.nama);
  const [email, setEmail] = useState(profil.email);
  const [fotoProfil, setFotoProfil] = useState(profil.fotoProfil || "");
  const [savedFotoProfil, setSavedFotoProfil] = useState(
    profil.fotoProfil || ""
  );
  const [processingFoto, setProcessingFoto] = useState(false);
  const [message, setMessage] = useState("");
  const [emailError, setEmailError] = useState("");
  const [berhasil, setBerhasil] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);

  function triggerFilePicker() {
    fileInputRef.current?.click();
  }

  async function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setMessage("");

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setBerhasil(false);
      setMessage(
        "Format foto tidak didukung. Pilih gambar JPG, PNG, WebP, atau GIF."
      );
      return;
    }

    if (file.size > MAX_ORIGINAL_BYTES) {
      setBerhasil(false);
      setMessage("Ukuran foto maksimal 2 MB.");
      return;
    }

    try {
      setProcessingFoto(true);
      const dataUrl = await compressProfileImage(file);
      setFotoProfil(dataUrl);
      setEditing(true);
      setBerhasil(true);
      setMessage("Foto siap disimpan. Klik Simpan Perubahan.");
    } catch (error) {
      setBerhasil(false);
      setMessage(
        error instanceof Error
          ? error.message
          : "Gagal memproses foto profil."
      );
    } finally {
      setProcessingFoto(false);
    }
  }

  function handleHapusFoto() {
    setFotoProfil("");
    setEditing(true);
    setBerhasil(true);
    setMessage("Foto profil akan dihapus. Klik Simpan Perubahan.");
  }

  function batal() {
    setNama(profil.nama);
    setEmail(profil.email);
    setFotoProfil(savedFotoProfil);
    setEmailError("");
    setEditing(false);
    setMessage("");
  }

  async function simpan() {
    if (email.trim()) {
      const err = validateEmailByRole(email, profil.role);
      if (err) {
        setEmailError(err);
        setBerhasil(false);
        setMessage(err);
        return;
      }
    }
    setEmailError("");

    setMenyimpan(true);
    setMessage("");

    const formData = new FormData();
    formData.append("nama", nama);
    formData.append("email", email);
    formData.append("fotoProfil", fotoProfil);

    const hasil = await updateProfile(formData);

    setMessage(hasil.message);
    setBerhasil(hasil.success);
    setMenyimpan(false);

    if (hasil.success) {
      setSavedFotoProfil(fotoProfil);
      setEditing(false);
      router.refresh();
    }
  }

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Profile</h1>

          <p>
            Kelola informasi akun dan foto profil Anda sebagai{" "}
            {profil.roleLabel}.
          </p>
        </div>
      </div>

      {message && (
        <div
          className={
            berhasil
              ? "profile-message profile-message-success"
              : "profile-message profile-message-error"
          }
        >
          <Icon name={berhasil ? "check" : "alert"} />
          {message}
        </div>
      )}

      <div className="profile-page-card">
        <div className="profile-page-top">
          <div className="profile-avatar-section">
            <div className="profile-avatar-wrap">
              <div className="profile-large-avatar">
                {fotoProfil ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={fotoProfil}
                    alt={`Foto profil ${nama}`}
                    className="profile-avatar-img"
                  />
                ) : (
                  inisial(nama)
                )}
              </div>

              <button
                type="button"
                className="profile-avatar-cam-btn"
                onClick={triggerFilePicker}
                disabled={processingFoto || menyimpan}
                title="Ubah foto profil"
                aria-label="Ubah foto profil"
              >
                <Icon name="camera" />
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="profile-file-input"
                onChange={handleFileChange}
              />
            </div>

            <div className="profile-avatar-info">
              <h2>{nama}</h2>
              <p>{profil.roleLabel}</p>

              <div className="profile-avatar-actions">
                <button
                  type="button"
                  className="profile-photo-btn"
                  onClick={triggerFilePicker}
                  disabled={processingFoto || menyimpan}
                >
                  <Icon name="upload" />
                  {processingFoto
                    ? "Memproses..."
                    : fotoProfil
                      ? "Ganti Foto"
                      : "Tambah Foto"}
                </button>

                {fotoProfil && (
                  <button
                    type="button"
                    className="profile-photo-btn is-danger"
                    onClick={handleHapusFoto}
                    disabled={processingFoto || menyimpan}
                  >
                    <Icon name="trash" />
                    Hapus Foto
                  </button>
                )}
              </div>

              <small className="profile-photo-hint">
                Format JPG, PNG, WebP, atau GIF (maks. 2 MB).
              </small>
            </div>
          </div>

          <span className="profile-role-badge">
            {profil.roleLabel}
          </span>
        </div>

        <div className="profile-divider"></div>

        <div className="profile-form">
          <div className="profile-field">
            <label>Nama Lengkap</label>

            <input
              type="text"
              value={nama}
              disabled={!editing}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Masukkan nama lengkap"
            />
          </div>

          <div className="profile-field">
            <label>Username</label>

            <input
              type="text"
              value={profil.username}
              disabled
            />

            <small>Username tidak dapat diubah.</small>
          </div>

          <div className="profile-field">
            <label>Email</label>

            <input
              type="email"
              value={email}
              disabled={!editing}
              onChange={(e) => {
                const val = e.target.value;
                setEmail(val);
                setEmailError(
                  val.trim()
                    ? validateEmailByRole(val, profil.role) || ""
                    : ""
                );
              }}
              placeholder={getEmailPlaceholderByRole(profil.role)}
              className={emailError ? "input-invalid" : undefined}
            />

            {emailError && (
              <small className="field-error-text" role="alert">
                {emailError}
              </small>
            )}
          </div>

          <div className="profile-field">
            <label>Role</label>

            <input
              type="text"
              value={profil.roleLabel}
              disabled
            />

            <small>Role hanya dapat diubah oleh admin.</small>
          </div>
        </div>

        <div className="profile-actions">
          {!editing ? (
            <button
              type="button"
              className="profile-edit-button"
              onClick={() => {
                setEditing(true);
                setMessage("");
              }}
            >
              <Icon name="edit" />
              Edit Profile
            </button>
          ) : (
            <>
              <button
                type="button"
                className="profile-cancel-button"
                onClick={batal}
                disabled={menyimpan}
              >
                Batal
              </button>

              <button
                type="button"
                className="profile-save-button"
                onClick={simpan}
                disabled={menyimpan || processingFoto || !nama.trim()}
              >
                <Icon name="check" />
                {menyimpan ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
