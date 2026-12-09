"use client";

import { useEffect, useMemo, useState } from "react";

import Icon from "../../components/Icon";
import {
  buildKodeMapel,
  DAFTAR_JURUSAN,
  DAFTAR_KELOMPOK_MAPEL,
  DAFTAR_PROGRAM_MAPEL,
  getMasterMapelFiltered,
  JURUSAN_MAPEL_OPTIONS,
  LABEL_JURUSAN,
  normalizeJurusan,
  type JurusanCode,
} from "../../../lib/akademik";

import {
  createMataPelajaran,
  updateMataPelajaran,
  deleteMataPelajaran,
} from "./actions";

type MataPelajaran = {
  _id: string;
  namaMapel?: string;
  kodeMapel?: string;
  kelompok?: string;
  jurusan?: string;
  programKelas?: string;
  guruPengampu?: string;
  aktif?: boolean;
};

type GuruOption = {
  nama: string;
  mataPelajaran?: string;
};

export default function MataPelajaranPage() {
  const [mapel, setMapel] = useState<MataPelajaran[]>([]);
  const [guruList, setGuruList] = useState<GuruOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingMapel, setEditingMapel] = useState<MataPelajaran | null>(null);

  const [selectedJurusan, setSelectedJurusan] = useState<string>("Semua Jurusan");
  const [selectedProgram, setSelectedProgram] = useState<string>("Reguler & Plus");
  const [selectedKelompok, setSelectedKelompok] = useState<string>("Umum");
  const [selectedMapel, setSelectedMapel] = useState<string>("");
  const [selectedGuru, setSelectedGuru] = useState<string>("");

  const [cari, setCari] = useState("");
  const [filterJurusan, setFilterJurusan] = useState("semua");
  const [filterProgram, setFilterProgram] = useState("semua");
  const [filterKelompok, setFilterKelompok] = useState("semua");

  const [message, setMessage] = useState("");

  async function loadData() {
    try {
      const [mapelRes, guruRes, usersRes] = await Promise.all([
        fetch("/api/admin/mata-pelajaran", { cache: "no-store" }),
        fetch("/api/admin/data-guru", { cache: "no-store" }),
        fetch("/api/admin/users", { cache: "no-store" }),
      ]);

      const [mapelData, guruData, usersData] = await Promise.all([
        mapelRes.json(),
        guruRes.json(),
        usersRes.json(),
      ]);

      if (mapelData.success) {
        setMapel(mapelData.data);
      } else {
        setMessage(mapelData.message || "Gagal mengambil data mata pelajaran.");
      }

      const guruMap = new Map<string, GuruOption>();
      if (guruData.success && Array.isArray(guruData.guru)) {
        for (const g of guruData.guru) {
          const nama = String(g.nama || "").trim();
          if (nama) {
            guruMap.set(nama.toLowerCase(), {
              nama,
              mataPelajaran: g.mataPelajaran,
            });
          }
        }
      }
      if (usersData.success && Array.isArray(usersData.users)) {
        for (const u of usersData.users) {
          if (u.role === "guru") {
            const nama = String(u.nama || "").trim();
            if (nama && !guruMap.has(nama.toLowerCase())) {
              guruMap.set(nama.toLowerCase(), { nama });
            }
          }
        }
      }
      setGuruList(
        Array.from(guruMap.values()).sort((a, b) =>
          a.nama.localeCompare(b.nama, "id")
        )
      );
    } catch (error) {
      console.error(error);
      setMessage("Gagal mengambil data mata pelajaran.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, []);

  const availableMapel = useMemo(() => {
    return getMasterMapelFiltered({
      jurusan: selectedJurusan,
      kelompok: selectedKelompok,
      programKelas: selectedProgram,
    });
  }, [selectedJurusan, selectedKelompok, selectedProgram]);

  const selectedMaster = useMemo(() => {
    return availableMapel.find((item) => item.namaMapel === selectedMapel) || null;
  }, [availableMapel, selectedMapel]);

  const computedKode = useMemo(() => {
    if (!selectedMaster) return "";
    return buildKodeMapel({
      master: selectedMaster,
      jurusan: selectedJurusan,
      programKelas: selectedProgram,
    });
  }, [selectedMaster, selectedJurusan, selectedProgram]);

  const filteredMapel = useMemo(() => {
    const query = cari.trim().toLowerCase();
    return mapel.filter((item) => {
      const jurusanItem = normalizeJurusan(item.jurusan || "Semua Jurusan");
      const programItem = item.programKelas || "Reguler & Plus";
      const kelompokItem = item.kelompok || "";

      if (filterJurusan !== "semua" && jurusanItem !== filterJurusan) {
        return false;
      }
      if (filterProgram !== "semua" && programItem !== filterProgram) {
        return false;
      }
      if (filterKelompok !== "semua" && kelompokItem !== filterKelompok) {
        return false;
      }
      if (!query) return true;

      return (
        (item.namaMapel || "").toLowerCase().includes(query) ||
        (item.kodeMapel || "").toLowerCase().includes(query) ||
        (item.guruPengampu || "").toLowerCase().includes(query) ||
        jurusanItem.toLowerCase().includes(query)
      );
    });
  }, [mapel, cari, filterJurusan, filterProgram, filterKelompok]);

  function openCreateForm() {
    setEditingMapel(null);
    setSelectedJurusan("Semua Jurusan");
    setSelectedProgram("Reguler & Plus");
    setSelectedKelompok("Umum");
    setSelectedMapel("");
    setSelectedGuru("");
    setShowForm(true);
    setMessage("");
  }

  function openEditForm(item: MataPelajaran) {
    const jurusanNormalized = normalizeJurusan(item.jurusan || "Semua Jurusan");
    const program = item.programKelas || "Reguler & Plus";
    const kelompok = item.kelompok || (jurusanNormalized === "Semua Jurusan" ? "Umum" : "Kejuruan");

    const matchingMaster = getMasterMapelFiltered({
      jurusan: jurusanNormalized,
      kelompok,
      programKelas: program,
    }).find((m) => m.namaMapel === item.namaMapel);

    setEditingMapel(item);
    setSelectedJurusan(jurusanNormalized);
    setSelectedProgram(program);
    setSelectedKelompok(kelompok);
    setSelectedMapel(matchingMaster ? matchingMaster.namaMapel : "");
    setSelectedGuru(item.guruPengampu || "");
    setShowForm(true);
    setMessage("");
  }

  function handleJurusanChange(nextJurusan: string) {
    setSelectedJurusan(nextJurusan);
    const nextKelompok =
      nextJurusan === "Semua Jurusan"
        ? selectedKelompok === "Kejuruan"
          ? "Umum"
          : selectedKelompok
        : "Kejuruan";
    setSelectedKelompok(nextKelompok);

    const nextOptions = getMasterMapelFiltered({
      jurusan: nextJurusan,
      kelompok: nextKelompok,
      programKelas: selectedProgram,
    });
    if (!nextOptions.some((item) => item.namaMapel === selectedMapel)) {
      setSelectedMapel("");
    }
  }

  function handleProgramChange(nextProgram: string) {
    setSelectedProgram(nextProgram);
    const nextOptions = getMasterMapelFiltered({
      jurusan: selectedJurusan,
      kelompok: selectedKelompok,
      programKelas: nextProgram,
    });
    if (!nextOptions.some((item) => item.namaMapel === selectedMapel)) {
      setSelectedMapel("");
    }
  }

  function handleKelompokChange(nextKelompok: string) {
    setSelectedKelompok(nextKelompok);
    const nextOptions = getMasterMapelFiltered({
      jurusan: selectedJurusan,
      kelompok: nextKelompok,
      programKelas: selectedProgram,
    });
    if (!nextOptions.some((item) => item.namaMapel === selectedMapel)) {
      setSelectedMapel("");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("jurusan", selectedJurusan);
    formData.set("programKelas", selectedProgram);
    formData.set("kelompok", selectedKelompok);
    formData.set("namaMapel", selectedMapel);
    formData.set("kodeMapel", computedKode);
    formData.set("guruPengampu", selectedGuru);

    const result = editingMapel
      ? await updateMataPelajaran(formData)
      : await createMataPelajaran(formData);

    setMessage(result.message);

    if (result.success) {
      setShowForm(false);
      setEditingMapel(null);
      setSelectedMapel("");
      setSelectedGuru("");
      form.reset();

      setLoading(true);
      await loadData();
    }
  }

  async function handleDelete(id: string) {
    const yakin = confirm(
      "Apakah Anda yakin ingin menghapus mata pelajaran ini?"
    );

    if (!yakin) {
      return;
    }

    const formData = new FormData();
    formData.append("id", id);

    const result = await deleteMataPelajaran(formData);
    setMessage(result.message);

    if (result.success) {
      setLoading(true);
      await loadData();
    }
  }

  const guruOptions = useMemo(() => {
    const names = guruList.map((g) => g.nama);
    if (selectedGuru && !names.includes(selectedGuru)) {
      return [selectedGuru, ...names];
    }
    return names;
  }, [guruList, selectedGuru]);

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Mata Pelajaran</h1>
          <p>
            Pilih mata pelajaran resmi sesuai jurusan (PPLG, MPLB, TJKT, DKV,
            BDR, Perhotelan) serta program kelas Reguler dan Plus.
          </p>
        </div>

        <button
          type="button"
          className="add-button"
          onClick={openCreateForm}
        >
          <Icon name="plus" />
          Tambah Mata Pelajaran
        </button>
      </div>

      <div className="management-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="book" />
          </div>

          <div>
            <span>Total Mata Pelajaran</span>
            <strong>{mapel.length}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="edit" />
          </div>

          <div>
            <span>Mapel Aktif</span>
            <strong>{mapel.filter((item) => item.aktif).length}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="kelas" />
          </div>

          <div>
            <span>Jurusan Tersedia</span>
            <strong>{DAFTAR_JURUSAN.length}</strong>
          </div>
        </div>
      </div>

      <div className="guru-toolbar">
        <div className="guru-search">
          <Icon name="search" />
          <input
            type="text"
            placeholder="Cari mapel, kode, jurusan, atau guru..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
        </div>

        <select
          aria-label="Filter Jurusan"
          value={filterJurusan}
          onChange={(e) => setFilterJurusan(e.target.value)}
        >
          <option value="semua">Semua Filter Jurusan</option>
          {JURUSAN_MAPEL_OPTIONS.map((jur) => (
            <option key={`filter-jur-${jur}`} value={jur}>
              {jur}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter Program Kelas"
          value={filterProgram}
          onChange={(e) => setFilterProgram(e.target.value)}
        >
          <option value="semua">Semua Program (Reguler & Plus)</option>
          {DAFTAR_PROGRAM_MAPEL.map((prog) => (
            <option key={`filter-prog-${prog}`} value={prog}>
              {prog}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter Kelompok"
          value={filterKelompok}
          onChange={(e) => setFilterKelompok(e.target.value)}
        >
          <option value="semua">Semua Kelompok</option>
          {DAFTAR_KELOMPOK_MAPEL.map((kel) => (
            <option key={`filter-kel-${kel}`} value={kel}>
              {kel}
            </option>
          ))}
        </select>
      </div>

      {message && <div className="management-message">{message}</div>}

      {showForm && (
        <div className="user-form-card">
          <div className="form-header">
            <div className="form-title">
              <div className="form-icon">
                <Icon name="book" />
              </div>

              <div>
                <h2>
                  {editingMapel
                    ? "Edit Mata Pelajaran"
                    : "Tambah Mata Pelajaran"}
                </h2>

                <p>
                  {editingMapel
                    ? "Perbarui pilihan mata pelajaran resmi sesuai jurusan dan kelas."
                    : "Pilih mata pelajaran dari daftar kurikulum sesuai jurusan dan kelas."}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="close-form"
              onClick={() => {
                setShowForm(false);
                setEditingMapel(null);
              }}
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit} className="user-form">
            {editingMapel && (
              <input type="hidden" name="id" value={editingMapel._id} />
            )}

            <div className="form-group">
              <label htmlFor="mapel-jurusan">Jurusan</label>
              <select
                id="mapel-jurusan"
                name="jurusan"
                value={selectedJurusan}
                onChange={(e) => handleJurusanChange(e.target.value)}
                required
              >
                <option value="Semua Jurusan">
                  Semua Jurusan (Mapel Umum / Muatan Lokal)
                </option>
                {DAFTAR_JURUSAN.map((jur) => (
                  <option key={jur} value={jur}>
                    {LABEL_JURUSAN[jur as JurusanCode]}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="mapel-program">Program Kelas</label>
              <select
                id="mapel-program"
                name="programKelas"
                value={selectedProgram}
                onChange={(e) => handleProgramChange(e.target.value)}
                required
              >
                <option value="Reguler & Plus">
                  Reguler & Plus (Semua Kelas)
                </option>
                <option value="Reguler">Kelas Reguler</option>
                <option value="Plus">Kelas Plus</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="mapel-kelompok">Kelompok Mata Pelajaran</label>
              <select
                id="mapel-kelompok"
                name="kelompok"
                value={selectedKelompok}
                onChange={(e) => handleKelompokChange(e.target.value)}
                required
              >
                <option value="Umum">Umum</option>
                <option
                  value="Kejuruan"
                  disabled={selectedJurusan === "Semua Jurusan"}
                >
                  {selectedJurusan === "Semua Jurusan"
                    ? "Kejuruan (Pilih jurusan terlebih dahulu)"
                    : `Kejuruan (${selectedJurusan})`}
                </option>
                <option value="Muatan Lokal">Muatan Lokal</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="mapel-nama">Nama Mata Pelajaran</label>
              <select
                id="mapel-nama"
                name="namaMapel"
                value={selectedMapel}
                onChange={(e) => setSelectedMapel(e.target.value)}
                required
              >
                <option value="">
                  {availableMapel.length
                    ? "Pilih Mata Pelajaran"
                    : "Tidak ada mapel untuk kombinasi ini"}
                </option>
                {availableMapel.map((item) => (
                  <option key={item.kodeDasar} value={item.namaMapel}>
                    {item.namaMapel}
                    {item.khususPlus ? " [Khusus Plus]" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="mapel-kode">Kode Mata Pelajaran (Otomatis)</label>
              <input
                id="mapel-kode"
                type="text"
                name="kodeMapel"
                value={computedKode}
                placeholder="Otomatis terisi saat memilih mapel"
                readOnly
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="mapel-guru">Guru Pengampu</label>
              {guruOptions.length > 0 ? (
                <select
                  id="mapel-guru"
                  name="guruPengampu"
                  value={selectedGuru}
                  onChange={(e) => setSelectedGuru(e.target.value)}
                  required
                >
                  <option value="">Pilih Guru Pengampu</option>
                  {guruOptions.map((nama) => (
                    <option key={nama} value={nama}>
                      {nama}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="mapel-guru"
                  type="text"
                  name="guruPengampu"
                  value={selectedGuru}
                  onChange={(e) => setSelectedGuru(e.target.value)}
                  placeholder="Belum ada data guru; isi nama guru pengampu"
                  required
                />
              )}
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => {
                  setShowForm(false);
                  setEditingMapel(null);
                }}
              >
                Batal
              </button>

              <button type="submit" className="save-button">
                <Icon name="edit" />
                {editingMapel
                  ? "Simpan Perubahan"
                  : "Simpan Mata Pelajaran"}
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
                <th>Mata Pelajaran</th>
                <th>Kode</th>
                <th>Jurusan</th>
                <th>Program Kelas</th>
                <th>Kelompok</th>
                <th>Guru Pengampu</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="empty-table">
                    Memuat data...
                  </td>
                </tr>
              ) : filteredMapel.length === 0 ? (
                <tr>
                  <td colSpan={9} className="empty-table">
                    Belum ada data mata pelajaran.
                  </td>
                </tr>
              ) : (
                filteredMapel.map((item, index) => (
                  <tr key={item._id}>
                    <td>{index + 1}</td>

                    <td>{item.namaMapel || "-"}</td>

                    <td>
                      {item.kodeMapel ? (
                        <span className="role-badge">{item.kodeMapel}</span>
                      ) : (
                        "-"
                      )}
                    </td>

                    <td>
                      <span className="role-badge">
                        {normalizeJurusan(item.jurusan || "Semua Jurusan")}
                      </span>
                    </td>

                    <td>{item.programKelas || "Reguler & Plus"}</td>

                    <td>{item.kelompok || "-"}</td>

                    <td>{item.guruPengampu || "-"}</td>

                    <td>
                      <span
                        className={
                          item.aktif ? "status-active" : "status-inactive"
                        }
                      >
                        {item.aktif ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>

                    <td>
                      <div className="action-buttons">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() => openEditForm(item)}
                        >
                          <Icon name="edit" />
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => handleDelete(item._id)}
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
