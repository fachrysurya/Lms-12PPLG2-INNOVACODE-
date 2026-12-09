"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Icon from "../../components/Icon";
import { normalizeJurusan } from "../../../lib/akademik";

type Jadwal = {
  _id: string;
  hari: string;
  jamMulai: string;
  jamSelesai: string;
  kelas: string;
  mataPelajaran: string;
  guru: string;
  ruang: string;
  aktif: boolean;
};

type KelasOption = {
  _id: string;
  namaKelas: string;
  jurusan?: string;
  programKelas?: string;
};

type MapelOption = {
  _id: string;
  namaMapel: string;
  jurusan?: string;
  programKelas?: string;
};

type GuruOption = {
  _id: string;
  nama: string;
};

const hari = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export default function JadwalPelajaranAdminPage() {
  const [jadwal, setJadwal] = useState<Jadwal[]>([]);
  const [kelas, setKelas] = useState<KelasOption[]>([]);
  const [mapel, setMapel] = useState<MapelOption[]>([]);
  const [guru, setGuru] = useState<GuruOption[]>([]);
  const [editing, setEditing] = useState<Jadwal | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedKelas, setSelectedKelas] = useState("");
  const [selectedMapel, setSelectedMapel] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    const [jadwalRes, kelasRes, mapelRes, guruRes] = await Promise.all([
      fetch("/api/admin/jadwal", { cache: "no-store" }),
      fetch("/api/admin/kelas", { cache: "no-store" }),
      fetch("/api/admin/mata-pelajaran", { cache: "no-store" }),
      fetch("/api/admin/data-guru", { cache: "no-store" }),
    ]);
    const [jadwalData, kelasData, mapelData, guruData] = await Promise.all([
      jadwalRes.json(),
      kelasRes.json(),
      mapelRes.json(),
      guruRes.json(),
    ]);
    if (jadwalData.success) setJadwal(jadwalData.jadwal);
    if (kelasData.success) setKelas(kelasData.kelas);
    if (mapelData.success) setMapel(mapelData.data);
    if (guruData.success) setGuru(guruData.guru);
    setLoading(false);
  }

  useEffect(() => {
    void Promise.resolve().then(load);
  }, []);

  const mapelSesuaiKelas = useMemo(() => {
    const kelasObj = kelas.find((k) => k.namaKelas === selectedKelas);
    if (!kelasObj) return mapel;

    const kelasJurusan = normalizeJurusan(kelasObj.jurusan || "");
    const kelasProgram = kelasObj.programKelas || "Reguler";

    const filtered = mapel.filter((item) => {
      const mapelJurusan = normalizeJurusan(item.jurusan || "Semua Jurusan");
      const mapelProgram = item.programKelas || "Reguler & Plus";

      const cocokJurusan =
        mapelJurusan === "Semua Jurusan" || mapelJurusan === kelasJurusan;
      const cocokProgram =
        mapelProgram === "Reguler & Plus" || mapelProgram === kelasProgram;

      return cocokJurusan && cocokProgram;
    });

    return filtered.length > 0 ? filtered : mapel;
  }, [kelas, mapel, selectedKelas]);

  function bukaTambah() {
    setEditing(null);
    setSelectedKelas("");
    setSelectedMapel("");
    setShowForm(true);
    setMessage("");
  }

  function bukaEdit(item: Jadwal) {
    setEditing(item);
    setSelectedKelas(item.kelas || "");
    setSelectedMapel(item.mataPelajaran || "");
    setShowForm(true);
    setMessage("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      id: editing?._id,
      hari: form.get("hari"),
      jamMulai: form.get("jamMulai"),
      jamSelesai: form.get("jamSelesai"),
      kelas: selectedKelas,
      mataPelajaran: selectedMapel,
      guru: form.get("guru"),
      ruang: form.get("ruang"),
      aktif: true,
    };
    const response = await fetch("/api/admin/jadwal", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    setMessage(data.message || "Jadwal tidak berhasil disimpan.");
    if (data.success) {
      setShowForm(false);
      setEditing(null);
      setLoading(true);
      await load();
    }
  }

  async function hapus(item: Jadwal) {
    if (!confirm(`Hapus jadwal ${item.mataPelajaran} pada hari ${item.hari}?`))
      return;
    const response = await fetch("/api/admin/jadwal", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item._id }),
    });
    const data = await response.json();
    setMessage(data.message);
    if (data.success) {
      setLoading(true);
      await load();
    }
  }

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Jadwal Pelajaran</h1>
          <p>Kelola jadwal pembelajaran yang akan dilihat oleh Kurikulum.</p>
        </div>
        <button className="add-button" onClick={bukaTambah}>
          <Icon name="plus" /> Tambah Jadwal
        </button>
      </div>
      {message && <div className="management-message">{message}</div>}
      {showForm && (
        <div className="user-form-card">
          <form className="user-form" onSubmit={submit}>
            <div className="form-group">
              <label>Hari</label>
              <select name="hari" defaultValue={editing?.hari || ""} required>
                <option value="" disabled>
                  Pilih hari
                </option>
                {hari.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Jam Mulai</label>
              <input
                type="time"
                name="jamMulai"
                defaultValue={editing?.jamMulai || ""}
                required
              />
            </div>
            <div className="form-group">
              <label>Jam Selesai</label>
              <input
                type="time"
                name="jamSelesai"
                defaultValue={editing?.jamSelesai || ""}
                required
              />
            </div>
            <div className="form-group">
              <label>Kelas</label>
              <select
                name="kelas"
                value={selectedKelas}
                onChange={(e) => {
                  setSelectedKelas(e.target.value);
                  setSelectedMapel("");
                }}
                required
              >
                <option value="" disabled>
                  Pilih kelas
                </option>
                {kelas.map((item) => (
                  <option key={item._id} value={item.namaKelas}>
                    {item.namaKelas} ({item.programKelas || "Reguler"})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Mata Pelajaran</label>
              <select
                name="mataPelajaran"
                value={selectedMapel}
                onChange={(e) => setSelectedMapel(e.target.value)}
                required
              >
                <option value="" disabled>
                  Pilih mata pelajaran
                </option>
                {mapelSesuaiKelas.map((item) => (
                  <option key={item._id} value={item.namaMapel}>
                    {item.namaMapel} ({item.jurusan || "Semua Jurusan"} ·{" "}
                    {item.programKelas || "Reguler & Plus"})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Guru Pengajar</label>
              <select name="guru" defaultValue={editing?.guru || ""} required>
                <option value="" disabled>
                  Pilih guru
                </option>
                {guru.map((item) => (
                  <option key={item._id} value={item.nama}>
                    {item.nama}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Ruang Kelas</label>
              <input
                name="ruang"
                defaultValue={editing?.ruang || ""}
                placeholder="Contoh: Lab PPLG 1"
                required
              />
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => setShowForm(false)}
              >
                Batal
              </button>
              <button type="submit" className="save-button">
                Simpan Jadwal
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
                <th>Hari</th>
                <th>Jam</th>
                <th>Kelas</th>
                <th>Mata Pelajaran</th>
                <th>Guru</th>
                <th>Ruang</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td className="empty-table" colSpan={8}>
                    Memuat jadwal...
                  </td>
                </tr>
              ) : jadwal.length === 0 ? (
                <tr>
                  <td className="empty-table" colSpan={8}>
                    Belum ada jadwal pelajaran.
                  </td>
                </tr>
              ) : (
                jadwal.map((item, index) => (
                  <tr key={item._id}>
                    <td>{index + 1}</td>
                    <td>{item.hari}</td>
                    <td>
                      {item.jamMulai} - {item.jamSelesai}
                    </td>
                    <td>{item.kelas}</td>
                    <td>{item.mataPelajaran}</td>
                    <td>{item.guru}</td>
                    <td>{item.ruang}</td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="edit-button"
                          onClick={() => bukaEdit(item)}
                        >
                          Edit
                        </button>
                        <button
                          className="delete-button"
                          onClick={() => hapus(item)}
                        >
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
