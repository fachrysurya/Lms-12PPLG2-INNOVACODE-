"use client";

import { useEffect, useMemo, useState } from "react";

import Icon from "../../components/Icon";
import {
  getEmailPlaceholderByRole,
  validateEmailByRole,
} from "../../../lib/emailValidation";

import {
  DAFTAR_JURUSAN,
  DAFTAR_TINGKAT,
  MASTER_MATA_PELAJARAN,
  normalizeJurusan,
} from "../../../lib/akademik";

import {
  createUser,
  updateUser,
  deleteUser,
} from "./actions";

type User = {
  _id: string;
  nama: string;
  username: string;
  email?: string;
  nisn?: string;
  nip?: string;
  role:
    | "admin"
    | "guru"
    | "siswa"
    | "kurikulum"
    | "kepala-sekolah";
  kelas?: string;
  jurusan?: string;
  mataPelajaran?: string;
  aktif: boolean;
};

type Kelas = {
  _id: string;
  namaKelas: string;
  jurusan: string;
  tingkat: string;
  programKelas?: string;
};

type DbMapelOption = {
  _id: string;
  namaMapel: string;
  kodeMapel?: string;
  jurusan?: string;
  programKelas?: string;
  guruPengampu?: string;
  aktif?: boolean;
};

const roleLabel: Record<User["role"], string> = {
  admin: "Admin",
  guru: "Guru",
  siswa: "Siswa",
  kurikulum: "Kurikulum",
  "kepala-sekolah": "Kepala Sekolah",
};

export default function ManajemenUserPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [kelasList, setKelasList] = useState<Kelas[]>([]);
  const [dbMapelList, setDbMapelList] = useState<DbMapelOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [kelasLoading, setKelasLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] =
    useState<User | null>(null);
  const [selectedRole, setSelectedRole] =
    useState<User["role"]>("siswa");
  const [selectedJurusan, setSelectedJurusan] = useState("");
  const [selectedTingkat, setSelectedTingkat] = useState("");
  const [selectedKelasId, setSelectedKelasId] = useState("");
  const [selectedMapel, setSelectedMapel] = useState("");
  const [selectedMapelId, setSelectedMapelId] = useState("");
  const [emailValue, setEmailValue] = useState("");
  const [emailError, setEmailError] = useState("");
  const [selectedAktif, setSelectedAktif] = useState(true);

  const [message, setMessage] = useState("");

  const masterMapelOptions = useMemo(() => {
    const dbNames = new Set(dbMapelList.map((m) => m.namaMapel));
    const set = new Set<string>();
    for (const item of MASTER_MATA_PELAJARAN) {
      if (!dbNames.has(item.namaMapel)) {
        set.add(item.namaMapel);
      }
    }
    if (
      selectedMapel &&
      !dbNames.has(selectedMapel) &&
      !set.has(selectedMapel)
    ) {
      set.add(selectedMapel);
    }
    return Array.from(set);
  }, [dbMapelList, selectedMapel]);

  const mapelSelectValue = useMemo(() => {
    if (selectedMapelId) {
      return `id:${selectedMapelId}`;
    }
    if (!selectedMapel) {
      return "";
    }
    const matchedDb = dbMapelList.find((m) => m.namaMapel === selectedMapel);
    return matchedDb ? `id:${matchedDb._id}` : `name:${selectedMapel}`;
  }, [dbMapelList, selectedMapel, selectedMapelId]);

  const kelasTersedia = kelasList.filter(
    (item) =>
      normalizeJurusan(item.jurusan) === selectedJurusan &&
      item.tingkat === selectedTingkat
  );

  async function loadUsers() {
    try {
      const response = await fetch("/api/admin/users", {
        cache: "no-store",
      });

      const data = await response.json();

      if (data.success) {
        setUsers(data.users);
      }
    } catch (error) {
      console.error(error);
      setMessage("Gagal mengambil data user.");
    } finally {
      setLoading(false);
    }
  }

  async function loadKelas() {
    try {
      const response = await fetch("/api/admin/kelas", {
        cache: "no-store",
      });
      const data = await response.json();

      if (data.success) {
        setKelasList(data.kelas);
      } else {
        setMessage(data.message || "Gagal mengambil data kelas.");
      }
    } catch (error) {
      console.error(error);
      setMessage("Gagal mengambil data kelas.");
    } finally {
      setKelasLoading(false);
    }
  }

  async function loadMapel() {
    try {
      const response = await fetch("/api/admin/mata-pelajaran", {
        cache: "no-store",
      });
      const data = await response.json();
      if (data.success && Array.isArray(data.data)) {
        const items = (data.data as DbMapelOption[]).filter(
          (item) => item.aktif !== false && Boolean(item.namaMapel)
        );
        setDbMapelList(items);
      }
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(loadKelas).then(loadMapel).then(loadUsers);
  }, []);

  function openCreateForm() {
    setEditingUser(null);
    setSelectedRole("siswa");
    setSelectedJurusan("");
    setSelectedTingkat("");
    setSelectedKelasId("");
    setSelectedMapel("");
    setSelectedMapelId("");
    setEmailValue("");
    setEmailError("");
    setSelectedAktif(true);
    setShowForm(true);
    setMessage("");
  }

  function openEditForm(user: User) {
    setEditingUser(user);
    setSelectedRole(user.role);
    const userJurusan = normalizeJurusan(user.jurusan || "");
    setSelectedJurusan(userJurusan);
    const kelasUser = kelasList.find(
      (item) =>
        item.namaKelas === user.kelas &&
        normalizeJurusan(item.jurusan) === userJurusan
    );
    setSelectedTingkat(kelasUser?.tingkat || "");
    setSelectedKelasId(kelasUser?._id || "");
    const userMapel = user.mataPelajaran || "";
    setSelectedMapel(userMapel);
    const matchedDb = dbMapelList.find(
      (m) =>
        m.namaMapel === userMapel &&
        (!m.guruPengampu || m.guruPengampu === user.nama)
    );
    setSelectedMapelId(matchedDb?._id || "");
    const initialEmail = user.email || "";
    setEmailValue(initialEmail);
    setEmailError(
      initialEmail ? validateEmailByRole(initialEmail, user.role) || "" : ""
    );
    setSelectedAktif(user.aktif);
    setShowForm(true);
    setMessage("");
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const clientEmailError = validateEmailByRole(emailValue, selectedRole);
    if (clientEmailError) {
      setEmailError(clientEmailError);
      return;
    }
    setEmailError("");

    // Simpan referensi form dulu. Setelah `await`, event.currentTarget
    // bisa menjadi null sehingga .reset() melempar error.
    const form = event.currentTarget;
    const formData = new FormData(form);

    const result = editingUser
      ? await updateUser(formData)
      : await createUser(formData);

    setMessage(result.message);

    if (!result.success && result.message.toLowerCase().includes("email")) {
      setEmailError(result.message);
    }

    if (result.success) {
      setShowForm(false);
      setEditingUser(null);
      setEmailValue("");
      setEmailError("");
      form.reset();

      setLoading(true);
      await loadUsers();
    }
  }

  async function handleDelete(id: string) {
    const yakin = confirm(
      "Apakah Anda yakin ingin menghapus user ini?"
    );

    if (!yakin) {
      return;
    }

    const formData = new FormData();
    formData.append("id", id);

    const result = await deleteUser(formData);

    setMessage(result.message);

    if (result.success) {
      setLoading(true);
      await loadUsers();
    }
  }

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Manajemen User</h1>

          <p>
            Kelola akun Admin, Guru, Siswa,
            Kurikulum, dan Kepala Sekolah.
          </p>
        </div>

        <button
          type="button"
          className="add-button"
          onClick={openCreateForm}
        >
          <Icon name="plus" />
          Tambah User
        </button>
      </div>

      <div className="management-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="users" />
          </div>

          <div>
            <span>Total User</span>
            <strong>{users.length}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="user" />
          </div>

          <div>
            <span>User Aktif</span>
            <strong>
              {
                users.filter((item) => item.aktif)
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
            <span>Jumlah Role</span>
            <strong>
              {
                new Set(
                  users.map((item) => item.role)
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
                <Icon name="user" />
              </div>

              <div>
                <h2>
                  {editingUser
                    ? "Edit User"
                    : "Tambah User"}
                </h2>

                <p>
                  {editingUser
                    ? "Perbarui data akun user."
                    : "Tambahkan akun user baru."}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="close-form"
              onClick={() => {
                setShowForm(false);
                setEditingUser(null);
              }}
            >
              ×
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="user-form"
          >
            {editingUser && (
              <input
                type="hidden"
                name="id"
                value={editingUser._id}
              />
            )}

            <div className="form-group">
              <label>Nama</label>

              <input
                type="text"
                name="nama"
                defaultValue={editingUser?.nama || ""}
                placeholder="Masukkan nama"
                required
              />
            </div>

            <div className="form-group">
              <label>Username</label>

              <input
                type="text"
                name="username"
                defaultValue={
                  editingUser?.username || ""
                }
                placeholder="Masukkan username"
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>

              <input
                type="password"
                name="password"
                minLength={6}
                placeholder={
                  editingUser
                    ? "Kosongkan jika tidak diubah (min. 6 karakter)"
                    : "Minimal 6 karakter"
                }
                required={!editingUser}
              />
            </div>

            <div className="form-group">
              <label htmlFor="user-email">Email</label>

              <input
                id="user-email"
                type="email"
                name="email"
                value={emailValue}
                onChange={(event) => {
                  const val = event.target.value;
                  setEmailValue(val);
                  setEmailError(validateEmailByRole(val, selectedRole) || "");
                }}
                placeholder={getEmailPlaceholderByRole(selectedRole)}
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
                  {selectedRole === "siswa"
                    ? "Wajib menggunakan domain @gmail.com."
                    : "Wajib menggunakan domain @gmail.com atau @citranegara.sch.id."}
                </small>
              )}
            </div>

            {selectedRole === "siswa" && (
              <div className="form-group">
                <label htmlFor="user-nisn">NISN</label>
                <input
                  id="user-nisn"
                  type="text"
                  name="nisn"
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  defaultValue={editingUser?.nisn || ""}
                  placeholder="Masukkan 10 digit NISN"
                  required
                />
              </div>
            )}

            {selectedRole === "kepala-sekolah" && (
              <div className="form-group">
                <label htmlFor="user-nip">NIP</label>
                <input
                  id="user-nip"
                  type="text"
                  name="nip"
                  defaultValue={editingUser?.nip || ""}
                  placeholder="Masukkan NIP"
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label>Role</label>

              <select
                name="role"
                value={selectedRole}
                onChange={(event) => {
                  const role = event.target.value as User["role"];
                  setSelectedRole(role);
                  if (emailValue.trim()) {
                    setEmailError(validateEmailByRole(emailValue, role) || "");
                  }
                  if (role !== "siswa") {
                    setSelectedJurusan("");
                    setSelectedTingkat("");
                    setSelectedKelasId("");
                  }
                  if (role !== "guru") {
                    setSelectedMapel("");
                    setSelectedMapelId("");
                  }
                }}
                required
              >
                <option value="admin">Admin</option>
                <option value="guru">Guru</option>
                <option value="siswa">Siswa</option>
                <option value="kurikulum">
                  Kurikulum
                </option>
                <option value="kepala-sekolah">
                  Kepala Sekolah
                </option>
              </select>
            </div>

            {selectedRole === "guru" && (
              <>
                <div className="form-group">
                  <label htmlFor="user-mapel">Mata Pelajaran</label>
                  <input
                    type="hidden"
                    name="mataPelajaran"
                    value={selectedMapel}
                  />
                  <input
                    type="hidden"
                    name="mataPelajaranId"
                    value={selectedMapelId}
                  />
                  <select
                    id="user-mapel"
                    value={mapelSelectValue}
                    onChange={(event) => {
                      const val = event.target.value;
                      if (val.startsWith("id:")) {
                        const id = val.slice(3);
                        const found = dbMapelList.find((m) => m._id === id);
                        setSelectedMapelId(id);
                        setSelectedMapel(found?.namaMapel || "");
                      } else if (val.startsWith("name:")) {
                        setSelectedMapelId("");
                        setSelectedMapel(val.slice(5));
                      } else {
                        setSelectedMapelId("");
                        setSelectedMapel("");
                      }
                    }}
                    required
                  >
                    <option value="">Pilih Mata Pelajaran</option>
                    {dbMapelList.length > 0 && (
                      <optgroup label="Mata Pelajaran Terdaftar">
                        {dbMapelList.map((item) => (
                          <option key={item._id} value={`id:${item._id}`}>
                            {item.namaMapel} — {item.jurusan || "Semua Jurusan"} (
                            {item.programKelas || "Reguler & Plus"})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {masterMapelOptions.length > 0 && (
                      <optgroup label="Katalog Mata Pelajaran Resmi">
                        {masterMapelOptions.map((namaMapel) => (
                          <option key={namaMapel} value={`name:${namaMapel}`}>
                            {namaMapel}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                  <small className="field-hint-text">
                    Data guru dan mata pelajaran otomatis masuk ke menu Data Guru &amp; Mata Pelajaran.
                  </small>
                </div>

                <div className="form-group">
                  <label htmlFor="user-telp-guru">No. Telepon (Opsional)</label>
                  <input
                    id="user-telp-guru"
                    type="tel"
                    name="noTelepon"
                    placeholder="08xxxxxxxxxx (opsional)"
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="user-aktif">Status Akun</label>

              <select
                id="user-aktif"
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

            {selectedRole === "siswa" && (
              <>
                <div className="form-group">
                  <label htmlFor="user-jurusan">Jurusan</label>
                  <select
                    id="user-jurusan"
                    name="jurusan"
                    value={selectedJurusan}
                    onChange={(event) => {
                      setSelectedJurusan(event.target.value);
                      setSelectedTingkat("");
                      setSelectedKelasId("");
                    }}
                    required
                    disabled={kelasLoading}
                  >
                    <option value="">Pilih Jurusan</option>
                    {DAFTAR_JURUSAN.map((jurusan) => (
                      <option key={`jurusan-${jurusan}`} value={jurusan}>
                        {jurusan}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="user-tingkat">Tingkat Kelas</label>
                  <select
                    id="user-tingkat"
                    name="tingkat"
                    value={selectedTingkat}
                    onChange={(event) => {
                      setSelectedTingkat(event.target.value);
                      setSelectedKelasId("");
                    }}
                    required
                    disabled={!selectedJurusan}
                  >
                    <option value="">
                      {selectedJurusan
                        ? "Pilih Tingkat"
                        : "Pilih jurusan terlebih dahulu"}
                    </option>
                    {DAFTAR_TINGKAT.map((tingkat) => (
                      <option key={`tingkat-${tingkat}`} value={tingkat}>
                        {tingkat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="user-kelas">Nama Kelas</label>
                  <select
                    id="user-kelas"
                    name="kelasId"
                    value={selectedKelasId}
                    onChange={(event) =>
                      setSelectedKelasId(event.target.value)
                    }
                    required
                    disabled={!selectedJurusan || !selectedTingkat || kelasLoading}
                  >
                    <option value="">
                      {!selectedJurusan || !selectedTingkat
                        ? "Pilih jurusan dan tingkat terlebih dahulu"
                        : kelasTersedia.length
                          ? "Pilih Nama Kelas"
                          : "Belum ada kelas untuk jurusan dan tingkat ini"}
                    </option>
                    {kelasTersedia.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.namaKelas} ({item.programKelas || "Reguler"})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="form-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => {
                  setShowForm(false);
                  setEditingUser(null);
                }}
              >
                Batal
              </button>

              <button
                type="submit"
                className="save-button"
              >
                <Icon name="edit" />
                {editingUser
                  ? "Simpan Perubahan"
                  : "Simpan User"}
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
                <th>Nama</th>
                <th>Username</th>
                <th>Email</th>
                <th>NISN</th>
                <th>NIP</th>
                <th>Role</th>
                <th>Mata Pelajaran</th>
                <th>Jurusan</th>
                <th>Kelas</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={12}
                    className="empty-table"
                  >
                    Memuat data...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={12}
                    className="empty-table"
                  >
                    Belum ada data user.
                  </td>
                </tr>
              ) : (
                users.map((user, index) => (
                  <tr key={user._id}>
                    <td>{index + 1}</td>

                    <td>{user.nama}</td>

                    <td>{user.username}</td>

                    <td>
                      {user.email || "-"}
                    </td>

                    <td>{user.nisn || "-"}</td>

                    <td>{user.nip || "-"}</td>

                    <td>
                      <span className="role-badge">
                        {roleLabel[user.role] || user.role || "-"}
                      </span>
                    </td>

                    <td>
                      {user.role === "guru"
                        ? user.mataPelajaran || "-"
                        : "-"}
                    </td>

                    <td>{user.jurusan || "-"}</td>

                    <td>{user.kelas || "-"}</td>

                    <td>
                      <span
                        className={
                          user.aktif
                            ? "status-active"
                            : "status-inactive"
                        }
                      >
                        {user.aktif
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
                            openEditForm(user)
                          }
                        >
                          <Icon name="edit" />
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() =>
                            handleDelete(user._id)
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