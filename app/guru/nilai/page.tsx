"use client";

import { useEffect, useMemo, useState } from "react";
import Icon from "../../components/Icon";
import { nilaiHasilAsesmen, nilaiPengumpulanTugas } from "./actions";

type JawabanItem = {
  pertanyaan: string;
  jawaban: string;
};

type PengumpulanNilai = {
  _id: string;
  namaSiswa: string;
  kelas: string;
  mataPelajaran: string;
  tugasId: string;
  judulTugas: string;
  jawaban: JawabanItem[];
  catatan: string;
  linkJawaban?: string;
  pdfUrl?: string;
  pdfNama?: string;
  dapatDinilaiOtomatis: boolean;
  dinilai: boolean;
  nilai: number;
  metodePenilaian: string;
  umpanBalik: string;
  dikumpulkanPada?: string;
};

type PengumpulanResponse = {
  success: boolean;
  message?: string;
  pengumpulan?: PengumpulanNilai[];
};

type HasilAsesmenGuru = {
  _id: string;
  namaSiswa: string;
  kelas: string;
  mataPelajaran: string;
  asesmenId: string;
  judulAsesmen: string;
  jenis: "esai" | "pg";
  soal: JawabanItem[];
  skor: number;
  dinilai: boolean;
  umpanBalik: string;
  dikerjakanPada?: string;
};

type HasilAsesmenResponse = {
  success: boolean;
  message?: string;
  hasil?: HasilAsesmenGuru[];
};

type TabNilai = "semua" | "tugas" | "asesmen";
type FilterStatus = "semua" | "belum" | "sudah";

type DetailPreview =
  | {
      kategori: "Tugas";
      namaSiswa: string;
      kelas: string;
      judul: string;
      mataPelajaran: string;
      waktu?: string;
      jawaban: JawabanItem[];
      catatan?: string;
      linkJawaban?: string;
      pdfUrl?: string;
      pdfNama?: string;
    }
  | {
      kategori: "Asesmen";
      namaSiswa: string;
      kelas: string;
      judul: string;
      mataPelajaran: string;
      jenisLabel: string;
      waktu?: string;
      jawaban: JawabanItem[];
    };

function formatAngka(nilai: number): string {
  return Number.isInteger(nilai) ? String(nilai) : nilai.toFixed(2);
}

function formatTanggal(value?: string): string {
  if (!value) return "-";

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function cocokFilter(
  dinilai: boolean,
  kataKunci: string,
  status: FilterStatus,
  fields: string[]
): boolean {
  const cocokStatus =
    status === "semua" ||
    (status === "sudah" && dinilai) ||
    (status === "belum" && !dinilai);

  if (!cocokStatus) return false;
  if (!kataKunci) return true;

  const query = kataKunci.toLowerCase();
  return fields.some((field) => field.toLowerCase().includes(query));
}

function DaftarJawaban({
  idPrefix,
  items,
  kosongTeks = "Tidak ada jawaban tertulis.",
}: {
  idPrefix: string;
  items: JawabanItem[];
  kosongTeks?: string;
}) {
  if (items.length === 0) {
    return <span className="nilai-kosong-isi">{kosongTeks}</span>;
  }

  return (
    <div className="nilai-jawaban-list">
      {items.map((item, index) => (
        <div className="nilai-jawaban-item" key={`${idPrefix}-${index}`}>
          <p className="nilai-jawaban-tanya">
            {index + 1}. {item.pertanyaan}
          </p>
          <p className="nilai-jawaban-isi">{item.jawaban || "-"}</p>
        </div>
      ))}
    </div>
  );
}

export default function GuruNilaiPage() {
  const [pengumpulan, setPengumpulan] = useState<PengumpulanNilai[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [gradingId, setGradingId] = useState("");

  const [hasilAsesmen, setHasilAsesmen] = useState<HasilAsesmenGuru[]>([]);
  const [loadingAsesmen, setLoadingAsesmen] = useState(true);
  const [asesmenMessage, setAsesmenMessage] = useState("");
  const [gradingAsesmenId, setGradingAsesmenId] = useState("");

  const [tab, setTab] = useState<TabNilai>("semua");
  const [cari, setCari] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("semua");
  const [detail, setDetail] = useState<DetailPreview | null>(null);

  async function muatPengumpulan() {
    try {
      setLoading(true);

      const response = await fetch("/api/guru/nilai/tugas", {
        cache: "no-store",
      });
      const data: PengumpulanResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Gagal mengambil pengumpulan tugas siswa."
        );
      }

      setPengumpulan(
        Array.isArray(data.pengumpulan) ? data.pengumpulan : []
      );
      setMessage("");
    } catch (error) {
      console.error("GET PENGUMPULAN NILAI GURU ERROR:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Gagal mengambil pengumpulan tugas siswa."
      );
    } finally {
      setLoading(false);
    }
  }

  async function muatHasilAsesmen() {
    try {
      setLoadingAsesmen(true);
      const response = await fetch("/api/guru/nilai/asesmen", {
        cache: "no-store",
      });
      const data: HasilAsesmenResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Gagal mengambil hasil asesmen.");
      }

      setHasilAsesmen(Array.isArray(data.hasil) ? data.hasil : []);
      setAsesmenMessage("");
    } catch (error) {
      console.error("GET HASIL ASESMEN GURU ERROR:", error);
      setAsesmenMessage(
        error instanceof Error
          ? error.message
          : "Gagal mengambil hasil asesmen."
      );
    } finally {
      setLoadingAsesmen(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => {
      void muatPengumpulan();
      void muatHasilAsesmen();
    });
  }, []);

  function muatSemua() {
    void muatPengumpulan();
    void muatHasilAsesmen();
  }

  async function simpanPenilaian(
    formData: FormData,
    item: PengumpulanNilai,
    metode: "otomatis" | "manual"
  ) {
    setGradingId(item._id);
    setMessage("");
    formData.set("pengumpulanId", item._id);
    formData.set("metode", metode);

    try {
      const result = await nilaiPengumpulanTugas(formData);
      setMessage(result.message);

      if (result.success) {
        await muatPengumpulan();
      }
    } catch (error) {
      console.error("SIMPAN PENILAIAN TUGAS ERROR:", error);
      setMessage("Gagal menyimpan penilaian tugas.");
    } finally {
      setGradingId("");
    }
  }

  async function handleNilaiManual(
    event: React.FormEvent<HTMLFormElement>,
    item: PengumpulanNilai
  ) {
    event.preventDefault();
    await simpanPenilaian(
      new FormData(event.currentTarget),
      item,
      "manual"
    );
  }

  async function handleNilaiAsesmen(
    event: React.FormEvent<HTMLFormElement>,
    item: HasilAsesmenGuru
  ) {
    event.preventDefault();
    setGradingAsesmenId(item._id);
    setAsesmenMessage("");
    const formData = new FormData(event.currentTarget);
    formData.set("hasilId", item._id);

    try {
      const result = await nilaiHasilAsesmen(formData);
      setAsesmenMessage(result.message);
      if (result.success) {
        await muatHasilAsesmen();
      }
    } catch (error) {
      console.error("SIMPAN NILAI ASESMEN GURU ERROR:", error);
      setAsesmenMessage("Gagal menyimpan nilai asesmen.");
    } finally {
      setGradingAsesmenId("");
    }
  }

  const ringkasan = useMemo(() => {
    const tugasBelum = pengumpulan.filter((item) => !item.dinilai).length;
    const asesmenBelum = hasilAsesmen.filter((item) => !item.dinilai).length;

    return {
      totalTugas: pengumpulan.length,
      tugasBelum,
      totalAsesmen: hasilAsesmen.length,
      asesmenBelum,
    };
  }, [pengumpulan, hasilAsesmen]);

  const tugasTersaring = useMemo(() => {
    const keyword = cari.trim();
    return pengumpulan.filter((item) =>
      cocokFilter(item.dinilai, keyword, filterStatus, [
        item.namaSiswa,
        item.kelas,
        item.mataPelajaran,
        item.judulTugas,
      ])
    );
  }, [pengumpulan, cari, filterStatus]);

  const asesmenTersaring = useMemo(() => {
    const keyword = cari.trim();
    return hasilAsesmen.filter((item) =>
      cocokFilter(item.dinilai, keyword, filterStatus, [
        item.namaSiswa,
        item.kelas,
        item.mataPelajaran,
        item.judulAsesmen,
      ])
    );
  }, [hasilAsesmen, cari, filterStatus]);

  const sedangMemuatSemua = loading || loadingAsesmen;

  return (
    <div className="management-page nilai-page">
      <div className="management-header">
        <div>
          <h1>Nilai Siswa</h1>
          <p>
            Tinjau pengumpulan tugas dan hasil asesmen siswa, lalu berikan nilai
            secara otomatis atau manual.
          </p>
        </div>

        <div className="nilai-header-aksi">
          <button
            type="button"
            className="add-button"
            onClick={muatSemua}
            disabled={sedangMemuatSemua}
          >
            {sedangMemuatSemua ? "Memuat..." : "Muat ulang semua"}
          </button>
        </div>
      </div>

      <div className="management-stats nilai-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="tugas" />
          </div>
          <div>
            <span>Tugas Terkumpul</span>
            <strong>{ringkasan.totalTugas}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="alert" />
          </div>
          <div>
            <span>Tugas Belum Dinilai</span>
            <strong>{ringkasan.tugasBelum}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="asesmen" />
          </div>
          <div>
            <span>Hasil Asesmen</span>
            <strong>{ringkasan.totalAsesmen}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Icon name="nilai" />
          </div>
          <div>
            <span>Asesmen Menunggu Nilai</span>
            <strong>{ringkasan.asesmenBelum}</strong>
          </div>
        </div>
      </div>

      <div className="guru-toolbar nilai-toolbar">
        <div className="nilai-tabs" role="tablist" aria-label="Kategori nilai">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "semua"}
            className={tab === "semua" ? "nilai-tab is-active" : "nilai-tab"}
            onClick={() => setTab("semua")}
          >
            Semua
            <span className="nilai-tab-count">
              {tugasTersaring.length + asesmenTersaring.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "tugas"}
            className={tab === "tugas" ? "nilai-tab is-active" : "nilai-tab"}
            onClick={() => setTab("tugas")}
          >
            Penilaian Tugas
            <span className="nilai-tab-count">{tugasTersaring.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "asesmen"}
            className={tab === "asesmen" ? "nilai-tab is-active" : "nilai-tab"}
            onClick={() => setTab("asesmen")}
          >
            Hasil Asesmen
            <span className="nilai-tab-count">{asesmenTersaring.length}</span>
          </button>
        </div>

        <div className="guru-search">
          <Icon name="search" />
          <input
            type="text"
            placeholder="Cari nama siswa, kelas, mapel, tugas, atau asesmen..."
            value={cari}
            onChange={(event) => setCari(event.target.value)}
          />
        </div>

        <select
          aria-label="Filter status penilaian"
          value={filterStatus}
          onChange={(event) =>
            setFilterStatus(event.target.value as FilterStatus)
          }
        >
          <option value="semua">Semua Status</option>
          <option value="belum">Belum Dinilai</option>
          <option value="sudah">Sudah Dinilai</option>
        </select>
      </div>

      {(tab === "semua" || tab === "tugas") && (
        <section className="dashboard-panel nilai-section-panel">
          <div className="dashboard-panel-header">
            <div>
              <h2>Penilaian Tugas</h2>
              <p>
                Tugas berkunci jawaban langsung dinilai otomatis saat siswa
                mengumpulkan. Perubahan nilai dari guru otomatis tampil di
                halaman siswa.
              </p>
            </div>
            <button
              type="button"
              className="nilai-refresh-btn"
              onClick={muatPengumpulan}
              disabled={loading}
            >
              {loading ? "Memuat..." : "Muat ulang tugas"}
            </button>
          </div>

          {message && (
            <div className="management-message" role="status">
              {message}
            </div>
          )}

          {loading ? (
            <div className="nilai-empty-state">
              Memuat pengumpulan tugas...
            </div>
          ) : pengumpulan.length === 0 ? (
            <div className="nilai-empty-state">
              Belum ada tugas yang dikumpulkan siswa untuk tugas Anda.
            </div>
          ) : tugasTersaring.length === 0 ? (
            <div className="nilai-empty-state">
              Tidak ada pengumpulan tugas yang cocok dengan pencarian atau filter.
            </div>
          ) : (
            <div className="nilai-table-wrapper">
              <table className="nilai-table">
                <thead>
                  <tr>
                    <th className="nilai-col-siswa">Siswa</th>
                    <th className="nilai-col-info">Tugas</th>
                    <th className="nilai-col-jawaban">Hasil Pengerjaan</th>
                    <th className="nilai-col-penilaian">Penilaian</th>
                  </tr>
                </thead>
                <tbody>
                  {tugasTersaring.map((item) => {
                    const linkValid =
                      item.linkJawaban && isHttpUrl(item.linkJawaban)
                        ? item.linkJawaban
                        : "";
                    const punyaIsi =
                      item.jawaban.length > 0 ||
                      Boolean(item.catatan) ||
                      Boolean(linkValid) ||
                      Boolean(item.pdfUrl);

                    return (
                      <tr key={item._id}>
                        <td>
                          <div className="nilai-cell-stack">
                            <span className="nilai-siswa-nama">
                              {item.namaSiswa}
                            </span>
                            <span className="role-badge">
                              {item.kelas || "-"}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div className="nilai-cell-stack">
                            <span className="nilai-item-judul">
                              {item.judulTugas}
                            </span>
                            <div className="nilai-meta-row">
                              <span className="nilai-meta-chip">
                                {item.mataPelajaran || "-"}
                              </span>
                            </div>
                            <small className="nilai-nis">
                              Dikumpulkan: {formatTanggal(item.dikumpulkanPada)}
                            </small>
                          </div>
                        </td>

                        <td>
                          <div className="nilai-jawaban-wrap">
                            {item.jawaban.length > 0 && (
                              <DaftarJawaban
                                idPrefix={item._id}
                                items={item.jawaban}
                              />
                            )}

                            {item.catatan && (
                              <div className="nilai-catatan-box">
                                <strong>Catatan siswa</strong>
                                {item.catatan}
                              </div>
                            )}

                            {(linkValid || item.pdfUrl || punyaIsi) && (
                              <div className="nilai-lampiran-row">
                                {linkValid && (
                                  <a
                                    href={linkValid}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="nilai-lampiran-btn"
                                  >
                                    <Icon name="link" />
                                    Buka link jawaban
                                  </a>
                                )}

                                {item.pdfUrl && (
                                  <a
                                    href={item.pdfUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="nilai-lampiran-btn"
                                  >
                                    <Icon name="file" />
                                    {item.pdfNama || "Lihat PDF"}
                                  </a>
                                )}

                                {punyaIsi && (
                                  <button
                                    type="button"
                                    className="view-button"
                                    onClick={() =>
                                      setDetail({
                                        kategori: "Tugas",
                                        namaSiswa: item.namaSiswa,
                                        kelas: item.kelas || "-",
                                        judul: item.judulTugas,
                                        mataPelajaran:
                                          item.mataPelajaran || "-",
                                        waktu: item.dikumpulkanPada,
                                        jawaban: item.jawaban,
                                        catatan: item.catatan,
                                        linkJawaban: linkValid,
                                        pdfUrl: item.pdfUrl,
                                        pdfNama: item.pdfNama,
                                      })
                                    }
                                  >
                                    <Icon name="eye" />
                                    Detail
                                  </button>
                                )}
                              </div>
                            )}

                            {!punyaIsi && (
                              <span className="nilai-kosong-isi">
                                Belum ada lampiran atau jawaban tertulis.
                              </span>
                            )}
                          </div>
                        </td>

                        <td>
                          <div className="nilai-status-box">
                            <span
                              className={`guru-status ${
                                item.dinilai
                                  ? "guru-status-aktif"
                                  : "guru-status-mendesak"
                              }`}
                            >
                              {item.dinilai ? "Sudah Dinilai" : "Belum Dinilai"}
                            </span>
                            {item.dinilai && (
                              <span className="nilai-skor-badge">
                                {formatAngka(item.nilai)}/100{" "}
                                <span className="nilai-skor-sub">
                                  ({item.metodePenilaian || "manual"})
                                </span>
                              </span>
                            )}
                          </div>

                          <form
                            key={`${item._id}-${item.dinilai}-${item.nilai}-${item.umpanBalik}`}
                            className="nilai-penilaian-form"
                            onSubmit={(event) => handleNilaiManual(event, item)}
                          >
                            <label>
                              Nilai manual (0-100)
                              <input
                                type="number"
                                name="nilai"
                                min={0}
                                max={100}
                                step="0.01"
                                placeholder="0 - 100"
                                defaultValue={item.dinilai ? item.nilai : ""}
                                required
                              />
                            </label>
                            <label>
                              Umpan balik
                              <textarea
                                name="umpanBalik"
                                rows={2}
                                placeholder="Tulis catatan untuk siswa..."
                                defaultValue={item.umpanBalik}
                              />
                            </label>
                            <div className="nilai-form-actions">
                              <button
                                type="submit"
                                className="nilai-submit-btn"
                                disabled={gradingId === item._id}
                              >
                                <Icon name="check" />
                                {gradingId === item._id
                                  ? "Menyimpan..."
                                  : item.dinilai
                                    ? "Perbarui nilai"
                                    : "Simpan manual"}
                              </button>
                              {item.dapatDinilaiOtomatis && (
                                <button
                                  type="button"
                                  className="nilai-final-btn kecil"
                                  disabled={gradingId === item._id}
                                  onClick={(event) => {
                                    const form = event.currentTarget.form;
                                    if (form) {
                                      void simpanPenilaian(
                                        new FormData(form),
                                        item,
                                        "otomatis"
                                      );
                                    }
                                  }}
                                >
                                  Nilai otomatis
                                </button>
                              )}
                            </div>
                          </form>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {(tab === "semua" || tab === "asesmen") && (
        <section className="dashboard-panel nilai-section-panel">
          <div className="dashboard-panel-header">
            <div>
              <h2>Hasil Asesmen</h2>
              <p>
                Nilai asesmen pilihan ganda langsung terhitung otomatis dan
                perubahan nilai dari guru otomatis diperbarui di halaman siswa.
              </p>
            </div>
            <button
              type="button"
              className="nilai-refresh-btn"
              onClick={muatHasilAsesmen}
              disabled={loadingAsesmen}
            >
              {loadingAsesmen ? "Memuat..." : "Muat ulang asesmen"}
            </button>
          </div>

          {asesmenMessage && (
            <div className="management-message" role="status">
              {asesmenMessage}
            </div>
          )}

          {loadingAsesmen ? (
            <div className="nilai-empty-state">Memuat hasil asesmen...</div>
          ) : hasilAsesmen.length === 0 ? (
            <div className="nilai-empty-state">
              Belum ada hasil asesmen dari siswa untuk asesmen Anda.
            </div>
          ) : asesmenTersaring.length === 0 ? (
            <div className="nilai-empty-state">
              Tidak ada hasil asesmen yang cocok dengan pencarian atau filter.
            </div>
          ) : (
            <div className="nilai-table-wrapper">
              <table className="nilai-table">
                <thead>
                  <tr>
                    <th className="nilai-col-siswa">Siswa</th>
                    <th className="nilai-col-info">Asesmen</th>
                    <th className="nilai-col-jawaban">Jawaban Siswa</th>
                    <th className="nilai-col-penilaian">
                      Nilai &amp; Umpan Balik
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {asesmenTersaring.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <div className="nilai-cell-stack">
                          <span className="nilai-siswa-nama">
                            {item.namaSiswa}
                          </span>
                          <span className="role-badge">
                            {item.kelas || "-"}
                          </span>
                        </div>
                      </td>

                      <td>
                        <div className="nilai-cell-stack">
                          <span className="nilai-item-judul">
                            {item.judulAsesmen}
                          </span>
                          <div className="nilai-meta-row">
                            <span className="nilai-meta-chip">
                              {item.mataPelajaran || "-"}
                            </span>
                            <span
                              className={`guru-badge guru-badge-${item.jenis}`}
                            >
                              {item.jenis === "pg" ? "Pilihan Ganda" : "Esai"}
                            </span>
                          </div>
                          <small className="nilai-nis">
                            Dikerjakan: {formatTanggal(item.dikerjakanPada)}
                          </small>
                        </div>
                      </td>

                      <td>
                        <div className="nilai-jawaban-wrap">
                          <DaftarJawaban
                            idPrefix={item._id}
                            items={item.soal}
                          />

                          {item.soal.length > 0 && (
                            <div className="nilai-lampiran-row">
                              <button
                                type="button"
                                className="view-button"
                                onClick={() =>
                                  setDetail({
                                    kategori: "Asesmen",
                                    namaSiswa: item.namaSiswa,
                                    kelas: item.kelas || "-",
                                    judul: item.judulAsesmen,
                                    mataPelajaran: item.mataPelajaran || "-",
                                    jenisLabel:
                                      item.jenis === "pg"
                                        ? "Pilihan Ganda"
                                        : "Esai",
                                    waktu: item.dikerjakanPada,
                                    jawaban: item.soal,
                                  })
                                }
                              >
                                <Icon name="eye" />
                                Lihat semua jawaban
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      <td>
                          <div className="nilai-status-box">
                            <span
                              className={`guru-status ${
                                item.dinilai
                                  ? "guru-status-aktif"
                                  : "guru-status-mendesak"
                              }`}
                            >
                              {item.dinilai ? "Sudah Dinilai" : "Menunggu Nilai"}
                            </span>
                            {(item.dinilai || item.jenis === "pg") && (
                              <span className="nilai-skor-badge">
                                {item.dinilai
                                  ? `${formatAngka(item.skor)}/100`
                                  : `Skor PG: ${formatAngka(item.skor)}/100`}
                              </span>
                            )}
                          </div>

                        <form
                          key={`${item._id}-${item.dinilai}-${item.skor}-${item.umpanBalik}`}
                          className="nilai-penilaian-form"
                          onSubmit={(event) => handleNilaiAsesmen(event, item)}
                        >
                          <label>
                            Nilai asesmen (0-100)
                            <input
                              type="number"
                              name="nilai"
                              min={0}
                              max={100}
                              step="0.01"
                              placeholder="0 - 100"
                              defaultValue={item.dinilai ? item.skor : ""}
                              required
                            />
                          </label>
                          <label>
                            Umpan balik
                            <textarea
                              name="umpanBalik"
                              rows={2}
                              placeholder="Tulis catatan atau umpan balik..."
                              defaultValue={item.umpanBalik}
                            />
                          </label>
                          <div className="nilai-form-actions">
                            <button
                              type="submit"
                              className="nilai-submit-btn"
                              disabled={gradingAsesmenId === item._id}
                            >
                              <Icon name="check" />
                              {gradingAsesmenId === item._id
                                ? "Menyimpan..."
                                : item.dinilai
                                  ? "Perbarui nilai"
                                  : "Simpan nilai"}
                            </button>
                          </div>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {detail && (
        <div
          className="guru-modal-backdrop"
          onClick={() => setDetail(null)}
        >
          <div
            className="guru-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="guru-modal-head">
              <div>
                <h2>
                  {detail.kategori}: {detail.judul}
                </h2>
                <small>
                  {detail.namaSiswa} • {detail.kelas} • {detail.mataPelajaran}
                  {detail.kategori === "Asesmen"
                    ? ` • ${detail.jenisLabel}`
                    : ""}
                  {detail.waktu ? ` • ${formatTanggal(detail.waktu)}` : ""}
                </small>
              </div>
              <button
                type="button"
                className="close-form"
                aria-label="Tutup detail"
                onClick={() => setDetail(null)}
              >
                ×
              </button>
            </div>

            <div className="guru-modal-body">
              {detail.kategori === "Tugas" && detail.catatan && (
                <div className="nilai-catatan-box">
                  <strong>Catatan siswa</strong>
                  {detail.catatan}
                </div>
              )}

              {detail.kategori === "Tugas" &&
                (detail.linkJawaban || detail.pdfUrl) && (
                  <div
                    className="nilai-lampiran-row"
                    style={{ marginTop: detail.catatan ? "12px" : 0 }}
                  >
                    {detail.linkJawaban && (
                      <a
                        href={detail.linkJawaban}
                        target="_blank"
                        rel="noreferrer"
                        className="nilai-lampiran-btn"
                      >
                        <Icon name="link" />
                        Buka link jawaban
                      </a>
                    )}
                    {detail.pdfUrl && (
                      <a
                        href={detail.pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="nilai-lampiran-btn"
                      >
                        <Icon name="file" />
                        {detail.pdfNama || "Lihat PDF"}
                      </a>
                    )}
                  </div>
                )}

              <div className="nilai-detail-section">
                <h4>Daftar Jawaban</h4>
                {detail.jawaban.length === 0 ? (
                  <p className="nilai-kosong-isi">
                    Tidak ada jawaban tertulis.
                  </p>
                ) : (
                  detail.jawaban.map((item, index) => (
                    <div
                      className="nilai-jawaban-item"
                      key={`modal-${index}`}
                    >
                      <p className="nilai-jawaban-tanya">
                        {index + 1}. {item.pertanyaan}
                      </p>
                      <p className="nilai-jawaban-isi">
                        {item.jawaban || "-"}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
