"use client";

import { useEffect, useMemo, useState } from "react";

import Icon from "../../components/Icon";
import {
  getEmailPlaceholderByRole,
  validateEmailByRole,
} from "../../../lib/emailValidation";
import {
  JURUSAN_MAPEL_OPTIONS,
  MASTER_MATA_PELAJARAN,
  normalizeJurusan,
} from "../../../lib/akademik";

import {
  createGuru,
  updateGuru,
  deleteGuru,
} from "./actions";

type Guru = {
  _id: string;
  userId?: string;
  username?: string;
  nama: string;
  nip: string;
  email: string;
  noTelepon: string;
  mataPelajaran: string;
  aktif: boolean;
};

type MapelOption = {
  _id: string;
  namaMapel: string;
  jurusan: string;
  kelompok: string;
  programKelas?: string;
};

export default function DataGuruPage() {
  const [guru, setGuru] = useState<Guru[]>([]);
  const [dbMapel, setDbMapel] = useState<MapelOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);

  const [editingGuru, setEditingGuru] =
    useState<Guru | null>(null);
  const [emailValue, setEmailValue] = useState("");
  const [emailError, setEmailError] = useState("");
  const [selectedMapel, setSelectedMapel] = useState("");
  const [selectedMapelId, setSelectedMapelId] = useState("");
  const [selectedAktif, setSelectedAktif] = useState(true);

  const [message, setMessage] = useState("");

  async function loadGuru() {
    try {
      const [response, mapelRes] = await Promise.all([
        fetch("/api/admin/data-guru", {
          cache: "no-store",
        }),
        fetch("/api/admin/mata-pelajaran", {
          cache: "no-store",
        }),
      ]);

      const [data, mapelData] = await Promise.all([
        response.json(),
        mapelRes.json(),
      ]);

      if (data.success) {
        setGuru(data.guru);
      } else {
        setMessage(
          data.message ||
            "Gagal mengambil data guru."
        );
      }

      if (mapelData.success && Array.isArray(mapelData.data)) {
        setDbMapel(
          mapelData.data.map(
            (m: {
              _id?: string;
              namaMapel?: string;
              jurusan?: string;
              kelompok?: string;
              programKelas?: string;
            }) => ({
              _id: String(m._id || ""),
              namaMapel: String(m.namaMapel || "").trim(),
              jurusan: normalizeJurusan(String(m.jurusan || "Semua Jurusan")),
              kelompok: String(m.kelompok || "Umum"),
              programKelas: String(m.programKelas || "Reguler & Plus"),
            })
          )
        );
      }
    } catch (error) {
      console.error(error);

      setMessage(
        "Gagal mengambil data guru."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(loadGuru);
  }, []);

  const mapelGrouped = useMemo(() => {
    const byJurusan = new Map<string, string[]>();
    for (const jur of JURUSAN_MAPEL_OPTIONS) {
      byJurusan.set(jur, []);
    }

    const addOption = (jurusan: string, namaMapel: string) => {
      if (!namaMapel) return;
      const key = byJurusan.has(jurusan) ? jurusan : "Semua Jurusan";
      const list = byJurusan.get(key) || [];
      if (!list.includes(namaMapel)) {
        list.push(namaMapel);
        byJurusan.set(key, list);
      }
    };

    for (const item of dbMapel) {
      addOption(item.jurusan, item.namaMapel);
    }
    for (const item of MASTER_MATA_PELAJARAN) {
      addOption(item.jurusan, item.namaMapel);
    }

    return Array.from(byJurusan.entries()).filter(
      ([, items]) => items.length > 0
    );
  }, [dbMapel]);

  const isLegacyMapel = useMemo(() => {
    if (!selectedMapel) return false;
    return !mapelGrouped.some(([, items]) => items.includes(selectedMapel));
  }, [mapelGrouped, selectedMapel]);

  function openCreateForm() {
    setEditingGuru(null);
    setEmailValue("");
    setEmailError("");
    setSelectedMapel("");
    setSelectedMapelId("");
    setSelectedAktif(true);
    setShowForm(true);
    setMessage("");
  }

  function openEditForm(item: Guru) {
    setEditingGuru(item);
    const initialEmail = item.email || "";
    setEmailValue(initialEmail);
    setEmailError(
      initialEmail ? validateEmailByRole(initialEmail, "guru") || "" : ""
    );
    const mapelName = item.mataPelajaran || "";
    setSelectedMapel(mapelName);
    const matchedDb = dbMapel.find((m) => m.namaMapel === mapelName);
    setSelectedMapelId(matchedDb?._id || "");
    setSelectedAktif(item.aktif);
    setShowForm(true);
    setMessage("");
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const clientEmailError = validateEmailByRole(emailValue, "guru");
    if (clientEmailError) {
      setEmailError(clientEmailError);
      return;
    }
    setEmailError("");

    // Simpan referensi form dulu. Setelah `await`, event.currentTarget
    // bisa menjadi null sehingga .reset() melempar error.
    const form = event.currentTarget;
    const formData = new FormData(form);

    const result = editingGuru
      ? await updateGuru(formData)
      : await createGuru(formData);

    setMessage(result.message);

    if (!result.success && result.message.toLowerCase().includes("email")) {
      setEmailError(result.message);
    }

    if (result.success) {
      setShowForm(false);
      setEditingGuru(null);
      setEmailValue("");
      setEmailError("");
      setSelectedMapel("");

      form.reset();

      setLoading(true);
      await loadGuru();
    }
  }

  async function handleDelete(id: string) {
    const yakin = confirm(
      "Apakah Anda yakin ingin menghapus data guru ini?"
    );

    if (!yakin) {
      return;
    }

    const formData = new FormData();

    formData.append("id", id);

    const result = await deleteGuru(formData);

    setMessage(result.message);

    if (result.success) {
      setLoading(true);
      await loadGuru();
    }
  }

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Data Guru</h1>

          <p>
            Kelola data guru yang terdaftar
            di Edu Class.
          </p>
        </div>

        <button
          type="button"
          className="add-button"
          onClick={openCreateForm}
        >
          <Icon name="plus" />
          Tambah Guru
        </button>
      </div>

      <div className="management-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="guru" />
          </div>

          <div>
            <span>Total Guru</span>
            <strong>{guru.length}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="user" />
          </div>

          <div>
            <span>Guru Aktif</span>
            <strong>
              {
                guru.filter((item) => item.aktif)
                  .length
              }
            </strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="book" />
          </div>

          <div>
            <span>Mata Pelajaran</span>
            <strong>
              {
                new Set(
                  guru.map(
                    (item) => item.mataPelajaran
                  )
                ).size
              }
            </strong>
          </div>
        </div>
      </div>

      {message && (
        <div className="management-message">
          {message}
        </div>
      )}

      {showForm && (
        <div className="user-form-card">
          <div className="form-header">
            <div className="form-title">
              <div className="form-icon">
                <Icon name="guru" />
              </div>

              <div>
                <h2>
                  {editingGuru
                    ? "Edit Data Guru"
                    : "Tambah Guru"}
                </h2>

                <p>
                  {editingGuru
                    ? "Perbarui data guru."
                    : "Tambahkan data guru baru."}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="close-form"
              onClick={() => {
                setShowForm(false);
                setEditingGuru(null);
              }}
            >
              ×
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="user-form"
          >
            {editingGuru && (
              <input
                type="hidden"
                name="id"
                value={editingGuru._id}
              />
            )}

            <div className="form-group">
              <label>Nama Guru</label>

              <input
                type="text"
                name="nama"
                defaultValue={
                  editingGuru?.nama || ""
                }
                placeholder="Masukkan nama guru"
                required
              />
            </div>

            <div className="form-group">
              <label>Username (Untuk Login)</label>

              <input
                type="text"
                name="username"
                defaultValue={editingGuru?.username || ""}
                placeholder="Masukkan username login guru"
                required={!editingGuru || !editingGuru.username}
              />
            </div>

            <div className="form-group">
              <label>Password (Untuk Login)</label>

              <input
                type="password"
                name="password"
                minLength={6}
                placeholder={
                  editingGuru?.username
                    ? "Kosongkan jika tidak diubah (min. 6 karakter)"
                    : "Minimal 6 karakter"
                }
                required={!editingGuru || !editingGuru.username}
              />
            </div>

            <div className="form-group">
              <label htmlFor="guru-email">Email</label>

              <input
                id="guru-email"
                type="email"
                name="email"
                value={emailValue}
                onChange={(event) => {
                  const val = event.target.value;
                  setEmailValue(val);
                  setEmailError(validateEmailByRole(val, "guru") || "");
                }}
                placeholder={getEmailPlaceholderByRole("guru")}
                className={emailError ? "input-invalid" : undefined}
                aria-invalid={Boolean(emailError)}
                required
              />

              {emailError ? (
                <small className="field-error-text" role="alert">
                  {emailError}
                </small>
              ) : (
                <small className="field-hint-text">
                  Wajib menggunakan domain @gmail.com atau @citranegara.sch.id.
                </small>
              )}
            </div>

            <div className="form-group">
              <label>No. Telepon</label>

              <input
                type="tel"
                name="noTelepon"
                defaultValue={
                  editingGuru?.noTelepon || ""
                }
                placeholder="08xxxxxxxxxx"
                required
              />
            </div>

            <div className="form-group">
              <label>Mata Pelajaran</label>

              <input
                type="hidden"
                name="mataPelajaranId"
                value={selectedMapelId}
              />

              <select
                name="mataPelajaran"
                value={selectedMapel}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedMapel(val);
                  const found = dbMapel.find((m) => m.namaMapel === val);
                  setSelectedMapelId(found?._id || "");
                }}
                required
              >
                <option value="">Pilih Mata Pelajaran</option>
                {isLegacyMapel && (
                  <option value={selectedMapel}>{selectedMapel}</option>
                )}
                {mapelGrouped.map(([jurusan, items]) => (
                  <optgroup key={jurusan} label={jurusan}>
                    {items.map((namaMapel) => (
                      <option key={`${jurusan}-${namaMapel}`} value={namaMapel}>
                        {namaMapel}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <small className="field-hint-text">
                Otomatis tersinkron ke akun login (Manajemen User) dan Mata Pelajaran.
              </small>
            </div>

            <div className="form-group">
              <label htmlFor="guru-aktif">Status Akun</label>
              <select
                id="guru-aktif"
                name="aktif"
                value={selectedAktif ? "true" : "false"}
                onChange={(event) =>
                  setSelectedAktif(event.target.value === "true")
                }
              >
                <option value="true">Aktif (Bisa Login)</option>
                <option value="false">Nonaktif (Tidak Bisa Login)</option>
              </select>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => {
                  setShowForm(false);
                  setEditingGuru(null);
                }}
              >
                Batal
              </button>

              <button
                type="submit"
                className="save-button"
              >
                <Icon name="edit" />
                {editingGuru
                  ? "Simpan Perubahan"
                  : "Simpan Guru"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="management-card">
        <div className="table-wrapper">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Nama Guru</th>
                <th>Username</th>
                <th>Email</th>
                <th>No. Telepon</th>
                <th>Mata Pelajaran</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="empty-table"
                  >
                    Memuat data...
                  </td>
                </tr>
              ) : guru.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="empty-table"
                  >
                    Belum ada data guru.
                  </td>
                </tr>
              ) : (
                guru.map((item, index) => (
                  <tr key={item._id}>
                    <td>{index + 1}</td>

                    <td>{item.nama}</td>

                    <td>{item.username || "-"}</td>

                    <td>{item.email}</td>

                    <td>{item.noTelepon}</td>

                    <td>
                      <span className="role-badge">
                        {item.mataPelajaran}
                      </span>
                    </td>

                    <td>
                      <span
                        className={
                          item.aktif
                            ? "status-active"
                            : "status-inactive"
                        }
                      >
                        {item.aktif
                          ? "Aktif"
                          : "Nonaktif"}
                      </span>
                    </td>

                    <td>
                      <div className="action-buttons">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() =>
                            openEditForm(item)
                          }
                        >
                          <Icon name="edit" />
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() =>
                            handleDelete(item._id)
                          }
                        >
                          <Icon name="trash" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}