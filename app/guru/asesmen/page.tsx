"use client";

import { useEffect, useMemo, useState } from "react";

import Icon from "../../components/Icon";
import ImportSoalPanel from "./ImportSoalPanel";

import {
  deleteAsesmen,
} from "./actions";

type JenisAsesmen = "esai" | "pg";

type SoalAsesmen = {
  pertanyaan: string;
  tipe?: JenisAsesmen;
  opsi: string[];
  jawabanBenar: number;
  kunciJawaban: string;
  bobot?: number;
  pembahasan?: string;
};

type Asesmen = {
  _id: string;
  judul: string;
  deskripsi: string;
  mataPelajaran: string;
  kelas: string;
  jenis: JenisAsesmen;
  durasi: number;
  poin: number;
  soal: SoalAsesmen[];
  guru: string;
  aktif: boolean;
  createdAt?: string;
};

export default function GuruAsesmenPage() {
  const [daftar, setDaftar] = useState<Asesmen[]>([]);
  const [guruMapel, setGuruMapel] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [showImport, setShowImport] = useState(false);

  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState("semua");

  const [detail, setDetail] = useState<Asesmen | null>(null);

  async function muat() {
    try {
      const res = await fetch("/api/guru/asesmen", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setDaftar(data.asesmen);
        if (typeof data.guruMapel === "string") {
          setGuruMapel(data.guruMapel);
        }
      } else {
        setMessage(data.message || "Gagal mengambil data asesmen.");
      }
    } catch (error) {
      console.error(error);
      setMessage("Gagal mengambil data asesmen.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(muat);
  }, []);

  const hasil = useMemo(() => {
    return daftar.filter((item) => {
      const cocokCari =
        item.judul.toLowerCase().includes(cari.toLowerCase()) ||
        item.mataPelajaran.toLowerCase().includes(cari.toLowerCase()) ||
        item.kelas.toLowerCase().includes(cari.toLowerCase());
      const cocokFilter = filter === "semua" || item.jenis === filter;
      return cocokCari && cocokFilter;
    });
  }, [daftar, cari, filter]);

  const ringkas = useMemo(() => {
    const total = daftar.length;
    const pg = daftar.filter((item) => item.jenis === "pg").length;
    const esai = daftar.filter((item) => item.jenis === "esai").length;
    return { total, pg, esai };
  }, [daftar]);

  async function handleDelete(id: string) {
    const yakin = confirm("Apakah Anda yakin ingin menghapus asesmen ini?");
    if (!yakin) return;

    const formData = new FormData();
    formData.append("id", id);
    const result = await deleteAsesmen(formData);
    setMessage(result.message);

    if (result.success) {
      setLoading(true);
      await muat();
    }
  }

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h1>Asesmen</h1>
          <p>
            {guruMapel
              ? `Buat dan kelola ujian CBT mata pelajaran ${guruMapel} dengan import file soal.`
              : "Buat dan kelola ujian CBT dengan import file soal."}
          </p>
        </div>

        <div className="guru-header-actions">
          <button
            type="button"
            className="add-button import-trigger-btn"
            onClick={() => {
              setShowImport(true);
              setMessage("");
            }}
          >
            <Icon name="upload" />
            Import Soal dari File
          </button>
        </div>
      </div>

      <div className="management-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="asesmen" />
          </div>
          <div>
            <span>Total Asesmen</span>
            <strong>{ringkas.total}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="check" />
          </div>
          <div>
            <span>Pilihan Ganda</span>
            <strong>{ringkas.pg}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="file" />
          </div>
          <div>
            <span>Esai</span>
            <strong>{ringkas.esai}</strong>
          </div>
        </div>
      </div>

      <div className="guru-toolbar">
        <div className="guru-search">
          <Icon name="search" />
          <input
            type="text"
            placeholder="Cari asesmen, mapel, atau kelas..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
        </div>

        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="semua">Semua Jenis</option>
          <option value="pg">Pilihan Ganda</option>
          <option value="esai">Esai</option>
        </select>
      </div>

      {message && (
        <div className="management-message">{message}</div>
      )}

      {showImport && (
        <ImportSoalPanel
          guruMapel={guruMapel}
          existingAsesmen={daftar.map((item) => ({
            _id: item._id,
            judul: item.judul,
            mataPelajaran: item.mataPelajaran,
            kelas: item.kelas,
            jenis: item.jenis,
          }))}
          onClose={() => setShowImport(false)}
          onSuccess={async (msg) => {
            setShowImport(false);
            setMessage(msg);
            setLoading(true);
            await muat();
          }}
        />
      )}

      <div className="guru-kartu-grid">
        {loading ? (
          <p className="guru-panel-empty">Memuat data...</p>
        ) : hasil.length === 0 ? (
          <div className="guru-panel-empty">
            <Icon name="file" />
            <p>Belum ada asesmen. Klik <strong>Import Soal dari File</strong> untuk membuat ujian CBT baru.</p>
          </div>
        ) : (
          hasil.map((item) => (
            <div className="guru-kartu" key={item._id}>
              <div className="guru-kartu-top">
                <span className={`guru-badge guru-badge-${item.jenis}`}>
                  {item.jenis === "pg" ? "Pilihan Ganda" : "Esai"}
                </span>

                <span
                  className={`guru-status guru-status-${item.aktif ? "aktif" : "selesai"}`}
                >
                  {item.aktif ? "Aktif" : "Nonaktif"}
                </span>
              </div>

              <h3>{item.judul}</h3>
              <p>{item.deskripsi || "Tanpa deskripsi."}</p>

              <div className="guru-kartu-meta">
                <span>{item.mataPelajaran}</span>
                <span>{item.kelas}</span>
                <span>{item.durasi} menit</span>
                <span>{item.soal?.length || 0} soal</span>
              </div>

              <div className="guru-kartu-aksi">
                <button
                  type="button"
                  className="view-button"
                  onClick={() => setDetail(item)}
                >
                  <Icon name="eye" />
                  Detail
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
            </div>
          ))
        )}
      </div>

      {detail && (
        <div
          className="guru-modal-backdrop"
          onClick={() => setDetail(null)}
        >
          <div
            className="guru-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="guru-modal-head">
              <div>
                <h2>{detail.judul}</h2>
                <small>
                  {detail.mataPelajaran} • {detail.kelas} •{" "}
                  {detail.durasi} menit • {detail.poin} poin
                </small>
              </div>

              <button
                type="button"
                className="close-form"
                onClick={() => setDetail(null)}
              >
                ×
              </button>
            </div>

            <div className="guru-modal-body">
              {detail.deskripsi && <p>{detail.deskripsi}</p>}

              {detail.soal?.length > 0 && (
                <div className="soal-preview">
                  <h4>
                    {detail.jenis === "pg"
                      ? "Soal Pilihan Ganda"
                      : "Soal Esai"}
                    {" "}({detail.soal.length} soal)
                  </h4>

                  {detail.soal.map((s, i) => (
                    <div key={i} className="soal-preview-item">
                      <strong>
                        {i + 1}. {s.pertanyaan}{" "}
                        {typeof s.bobot === "number" && s.bobot > 0 && (
                          <span className="soal-bobot-tag">
                            (Bobot: {s.bobot})
                          </span>
                        )}
                      </strong>

                      {(s.tipe || detail.jenis) === "pg" &&
                        s.opsi?.length > 0 && (
                          <ul className="soal-preview-opsi">
                            {s.opsi.map((o, oi) => (
                              <li
                                key={oi}
                                className={
                                  s.jawabanBenar === oi ? "opsi-benar" : ""
                                }
                              >
                                {String.fromCharCode(65 + oi)}. {o}
                              </li>
                            ))}
                          </ul>
                        )}

                      {(s.tipe || detail.jenis) === "esai" &&
                        s.kunciJawaban && (
                          <small>Kunci: {s.kunciJawaban}</small>
                        )}

                      {s.pembahasan && (
                        <small className="soal-pembahasan-note">
                          Pembahasan: {s.pembahasan}
                        </small>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
