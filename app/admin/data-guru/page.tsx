"use client";

import { useEffect, useState } from "react";

import Icon from "../../components/Icon";
import {
  getEmailPlaceholderByRole,
  validateEmailByRole,
} from "../../../lib/emailValidation";

import {
  createGuru,
  updateGuru,
  deleteGuru,
} from "./actions";

type Guru = {
  _id: string;
  nama: string;
  nip: string;
  email: string;
  noTelepon: string;
  mataPelajaran: string;
  aktif: boolean;
};

export default function DataGuruPage() {
  const [guru, setGuru] = useState<Guru[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);

  const [editingGuru, setEditingGuru] =
    useState<Guru | null>(null);
  const [emailValue, setEmailValue] = useState("");
  const [emailError, setEmailError] = useState("");

  const [message, setMessage] = useState("");

  async function loadGuru() {
    try {
      const response = await fetch(
        "/api/admin/data-guru",
        {
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (data.success) {
        setGuru(data.guru);
      } else {
        setMessage(
          data.message ||
            "Gagal mengambil data guru."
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

  function openCreateForm() {
    setEditingGuru(null);
    setEmailValue("");
    setEmailError("");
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
              <label>NIP</label>

              <input
                type="text"
                name="nip"
                defaultValue={
                  editingGuru?.nip || ""
                }
                placeholder="Masukkan NIP"
                required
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
                type="text"
                name="mataPelajaran"
                defaultValue={
                  editingGuru?.mataPelajaran || ""
                }
                placeholder="Contoh: Matematika"
                required
              />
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
                <th>NIP</th>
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

                    <td>{item.nip}</td>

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