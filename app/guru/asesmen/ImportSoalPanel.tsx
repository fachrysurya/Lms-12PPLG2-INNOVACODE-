"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../components/Icon";
import {
  filterMapelUntukKelas,
  type KelasFilterable,
  type MapelFilterable,
} from "../../../lib/akademik";
import {
  FailedQuestionBlock,
  ImportedQuestionType,
  ImportedSoalItem,
  revalidateImportedSoalList,
} from "../../../lib/questionParser";
import { appendSoalAsesmen, createAsesmen } from "./actions";

export type ExistingAsesmenSummary = {
  _id: string;
  judul: string;
  mataPelajaran: string;
  kelas: string;
  jenis: "esai" | "pg";
};

type ImportSoalPanelProps = {
  guruMapel?: string;
  existingAsesmen: ExistingAsesmenSummary[];
  onClose: () => void;
  onSuccess: (message: string) => Promise<void> | void;
};

type PreviewFilter = "semua" | "valid" | "perlu-diperiksa" | "duplikat";

const SAMPLE_TEMPLATE_TXT = `Q1: SMK Citra Negara berencana membangun sebuah Learning Management System (LMS). Siapa saja level pengguna utama yang wajib ada?

A. Siswa, Orang Tua, dan Alumni
B. Admin, Guru, dan Siswa
C. Kepala Sekolah, Satpam, dan Guru
D. Programmer, Desainer, dan Tester
E. Admin, Kasir, dan Nasabah

Kunci Jawaban: B
Bobot: 2
Pembahasan: Admin, Guru, dan Siswa merupakan role utama dalam sistem LMS.

Q2> Bahasa pemrograman utama yang digunakan pada Next.js adalah...
A>: Python
B>: PHP
C>: TypeScript / JavaScript
D>: Ruby
E>: C++
PT>: 2
K>: C
`;

function createEmptyManualSoal(index: number): ImportedSoalItem {
  return {
    id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    nomorAsli: String(index),
    pertanyaan: "",
    tipe: "pg",
    opsi: ["", "", "", ""],
    jawabanBenar: 0,
    kunciRaw: "A",
    kunciJawaban: "A",
    bobot: 1,
    pembahasan: "",
    selected: true,
    warnings: ["Teks pertanyaan masih kosong."],
    isDuplicate: false,
    duplicateOf: null,
    missingKey: false,
    needsReview: true,
  };
}

export default function ImportSoalPanel({
  guruMapel = "",
  existingAsesmen,
  onClose,
  onSuccess,
}: ImportSoalPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [fileName, setFileName] = useState("");
  const [fileFormat, setFileFormat] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const [soalList, setSoalList] = useState<ImportedSoalItem[]>([]);
  const [gagalList, setGagalList] = useState<FailedQuestionBlock[]>([]);
  const [hasUploaded, setHasUploaded] = useState(false);

  const [filterMode, setFilterMode] = useState<PreviewFilter>("semua");
  const [showGuide, setShowGuide] = useState(false);
  const [editingItem, setEditingItem] = useState<ImportedSoalItem | null>(null);

  const [saveMode, setSaveMode] = useState<"baru" | "gabung">("baru");
  const [targetAsesmenId, setTargetAsesmenId] = useState(
    existingAsesmen[0]?._id || ""
  );

  const [judul, setJudul] = useState("");
  const [mataPelajaran, setMataPelajaran] = useState(guruMapel);
  const [kelas, setKelas] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [durasi, setDurasi] = useState(60);
  const [bobotMassal, setBobotMassal] = useState("2");
  const [kelasList, setKelasList] = useState<KelasFilterable[]>([]);
  const [mapelList, setMapelList] = useState<MapelFilterable[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/kelas", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/admin/mata-pelajaran", { cache: "no-store" }).then((r) =>
        r.json()
      ),
    ])
      .then(([kelasData, mapelData]) => {
        if (kelasData?.success && Array.isArray(kelasData.kelas)) {
          setKelasList(kelasData.kelas);
        }
        if (mapelData?.success && Array.isArray(mapelData.data)) {
          setMapelList(mapelData.data);
        }
      })
      .catch(() => {});
  }, []);

  const mapelOptions = useMemo(() => {
    return filterMapelUntukKelas(mapelList, kelasList, kelas);
  }, [mapelList, kelasList, kelas]);

  const stats = useMemo(() => {
    const totalBerhasil = soalList.length;
    const totalGagal = gagalList.length;
    const totalTanpaKunci = soalList.filter((s) => s.missingKey).length;
    const totalPerluDiperiksa = soalList.filter((s) => s.needsReview).length;
    const totalDuplikat = soalList.filter((s) => s.isDuplicate).length;
    const totalDipilih = soalList.filter((s) => s.selected).length;
    const totalBobotDipilih = soalList
      .filter((s) => s.selected)
      .reduce((acc, s) => acc + (s.bobot > 0 ? s.bobot : 1), 0);

    return {
      totalBerhasil,
      totalGagal,
      totalTanpaKunci,
      totalPerluDiperiksa,
      totalDuplikat,
      totalDipilih,
      totalBobotDipilih,
    };
  }, [soalList, gagalList]);

  const filteredSoal = useMemo(() => {
    return soalList.filter((item) => {
      if (filterMode === "valid") return !item.needsReview;
      if (filterMode === "perlu-diperiksa") return item.needsReview;
      if (filterMode === "duplikat") return item.isDuplicate;
      return true;
    });
  }, [soalList, filterMode]);

  function applyRevalidation(nextItems: ImportedSoalItem[]) {
    const { soal } = revalidateImportedSoalList(nextItems);
    setSoalList(soal);
  }

  async function processFile(file: File) {
    setIsUploading(true);
    setErrorMsg("");
    setInfoMsg("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/guru/asesmen/import", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setErrorMsg(data.message || "Gagal memproses file soal.");
        return;
      }

      const parsedSoal: ImportedSoalItem[] = Array.isArray(data.soal)
        ? data.soal
        : [];
      const parsedFailed: FailedQuestionBlock[] = Array.isArray(
        data.gagalDibaca
      )
        ? data.gagalDibaca
        : [];

      setFileName(data.fileName || file.name);
      setFileFormat(data.format || "");
      setSoalList(parsedSoal);
      setGagalList(parsedFailed);
      setHasUploaded(true);
      setFilterMode("semua");

      if (!judul) {
        const cleanTitle = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
        setJudul(cleanTitle);
      }

      if (parsedSoal.length > 0) {
        const withKeys = parsedSoal.filter((s) => !s.missingKey).length;
        setInfoMsg(
          `Berhasil membaca ${parsedSoal.length} soal (${withKeys} kunci jawaban terdeteksi otomatis) dari ${file.name}. Silakan periksa preview sebelum disimpan.`
        );
      } else {
        setErrorMsg(
          "Tidak ada soal yang berhasil dikonversi dari file ini. Periksa format dokumen pada panduan."
        );
      }
    } catch (err) {
      console.error("UPLOAD IMPORT ERROR:", err);
      setErrorMsg("Terjadi kesalahan saat mengunggah atau membaca file.");
    } finally {
      setIsUploading(false);
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    event.target.value = "";
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  function toggleSelect(id: string) {
    setSoalList((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item
      )
    );
  }

  function selectAll(checked: boolean) {
    setSoalList((prev) => prev.map((item) => ({ ...item, selected: checked })));
  }

  function selectOnlyValid() {
    setSoalList((prev) =>
      prev.map((item) => ({ ...item, selected: !item.needsReview }))
    );
  }

  function uncheckDuplicates() {
    setSoalList((prev) =>
      prev.map((item) =>
        item.isDuplicate ? { ...item, selected: false } : item
      )
    );
  }

  function handleWeightChange(id: string, value: string) {
    const numeric = Number(value);
    const updated = soalList.map((item) =>
      item.id === id
        ? {
            ...item,
            bobot: Number.isFinite(numeric) ? numeric : 0,
          }
        : item
    );
    applyRevalidation(updated);
  }

  function handleQuickSelectKey(id: string, optionIndex: number) {
    const letter = String.fromCharCode(65 + optionIndex);
    const updated = soalList.map((item) =>
      item.id === id
        ? {
            ...item,
            jawabanBenar: optionIndex,
            kunciJawaban: letter,
            kunciRaw: letter,
          }
        : item
    );
    applyRevalidation(updated);
  }

  function applyBulkWeight() {
    const numeric = Number(bobotMassal);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setErrorMsg("Bobot massal harus lebih dari 0.");
      return;
    }
    setErrorMsg("");
    const updated = soalList.map((item) => ({ ...item, bobot: numeric }));
    applyRevalidation(updated);
    setInfoMsg(`Bobot seluruh soal (${soalList.length}) diatur ke ${numeric}.`);
  }

  function handleDeleteSoal(id: string) {
    const updated = soalList.filter((item) => item.id !== id);
    applyRevalidation(updated);
  }

  function handleAddManualSoal() {
    const newItem = createEmptyManualSoal(soalList.length + 1);
    const updated = [...soalList, newItem];
    applyRevalidation(updated);
    setHasUploaded(true);
    setEditingItem(newItem);
  }

  function saveEditedItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingItem) return;

    const cleanPertanyaan = editingItem.pertanyaan.trim();
    if (!cleanPertanyaan) {
      setErrorMsg("Pertanyaan tidak boleh kosong.");
      return;
    }

    let finalOpsi: string[] = [];
    let finalJawabanBenar = -1;
    let finalKunciJawaban = editingItem.kunciJawaban.trim();

    if (editingItem.tipe === "pg") {
      const opsiEntries = editingItem.opsi
        .map((o, idx) => ({ text: o.trim(), idx }))
        .filter((entry) => Boolean(entry.text));

      finalOpsi = opsiEntries.map((entry) => entry.text);
      finalJawabanBenar = opsiEntries.findIndex(
        (entry) => entry.idx === editingItem.jawabanBenar
      );
      finalKunciJawaban =
        finalJawabanBenar >= 0 ? String.fromCharCode(65 + finalJawabanBenar) : "";
    }

    const updatedItem: ImportedSoalItem = {
      ...editingItem,
      pertanyaan: cleanPertanyaan,
      opsi: finalOpsi,
      jawabanBenar: finalJawabanBenar,
      kunciRaw: finalKunciJawaban,
      kunciJawaban: finalKunciJawaban,
      bobot:
        Number.isFinite(editingItem.bobot) && editingItem.bobot > 0
          ? editingItem.bobot
          : 1,
      pembahasan: editingItem.pembahasan.trim(),
    };

    const exists = soalList.some((s) => s.id === updatedItem.id);
    const nextList = exists
      ? soalList.map((s) => (s.id === updatedItem.id ? updatedItem : s))
      : [...soalList, updatedItem];

    applyRevalidation(nextList);
    setEditingItem(null);
    setErrorMsg("");
  }

  function downloadTemplateTxt() {
    const blob = new Blob([SAMPLE_TEMPLATE_TXT], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "contoh-import-soal-cbt.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleSaveImported(importAll: boolean) {
    setErrorMsg("");
    setInfoMsg("");

    const itemsToSave = importAll
      ? soalList
      : soalList.filter((item) => item.selected);

    if (itemsToSave.length === 0) {
      setErrorMsg("Pilih minimal 1 soal untuk disimpan ke database.");
      return;
    }

    const invalidItems = itemsToSave.filter((item) => {
      if (!item.pertanyaan.trim()) return true;
      if (item.tipe === "pg") {
        return (
          item.opsi.length < 2 ||
          item.jawabanBenar < 0 ||
          item.jawabanBenar >= item.opsi.length
        );
      }
      return false;
    });

    if (invalidItems.length > 0) {
      setErrorMsg(
        `Masih ada ${invalidItems.length} soal terpilih yang belum lengkap (kurang opsi atau belum ada kunci jawaban). Perbaiki atau hapus centangnya terlebih dahulu.`
      );
      setFilterMode("perlu-diperiksa");
      return;
    }

    if (saveMode === "baru") {
      const effectiveMapel = guruMapel || mataPelajaran.trim();
      if (!judul.trim() || !effectiveMapel || !kelas.trim()) {
        setErrorMsg(
          "Judul ujian, mata pelajaran, dan kelas wajib diisi untuk membuat ujian baru."
        );
        return;
      }
    } else if (!targetAsesmenId) {
      setErrorMsg("Pilih ujian tujuan terlebih dahulu.");
      return;
    }

    setIsSaving(true);

    try {
      const payloadSoal = itemsToSave.map((item) => ({
        pertanyaan: item.pertanyaan.trim(),
        tipe: item.tipe,
        opsi: item.tipe === "pg" ? item.opsi : [],
        jawabanBenar: item.tipe === "pg" ? item.jawabanBenar : -1,
        kunciJawaban: item.kunciJawaban.trim(),
        bobot: item.bobot > 0 ? item.bobot : 1,
        pembahasan: item.pembahasan.trim(),
      }));

      const formData = new FormData();
      formData.set("soal", JSON.stringify(payloadSoal));

      let result: { success: boolean; message: string };

      if (saveMode === "baru") {
        const hasPg = payloadSoal.some((s) => s.tipe === "pg");
        const totalPoin = payloadSoal.reduce((sum, s) => sum + s.bobot, 0);

        formData.set("judul", judul.trim());
        formData.set("mataPelajaran", guruMapel || mataPelajaran.trim());
        formData.set("kelas", kelas.trim());
        formData.set("deskripsi", deskripsi.trim());
        formData.set("durasi", String(durasi > 0 ? durasi : 60));
        formData.set("poin", String(totalPoin > 0 ? totalPoin : 100));
        formData.set("jenis", hasPg ? "pg" : "esai");

        result = await createAsesmen(formData);
      } else {
        formData.set("id", targetAsesmenId);
        result = await appendSoalAsesmen(formData);
      }

      if (!result.success) {
        setErrorMsg(result.message);
        return;
      }

      await onSuccess(result.message);
    } catch (err) {
      console.error("SAVE IMPORTED SOAL ERROR:", err);
      setErrorMsg("Gagal menyimpan soal ke database.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="import-soal-card">
      <div className="form-header">
        <div className="form-title">
          <div className="form-icon">
            <Icon name="upload" />
          </div>
          <div>
            <h2>Import Soal Ujian CBT dari File</h2>
            <p>
              Unggah dokumen DOCX, PDF, TXT, atau XLSX untuk mengonversi
              puluhan soal sekaligus secara otomatis.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="close-form"
          onClick={onClose}
          aria-label="Tutup panel import"
        >
          ×
        </button>
      </div>

      {/* AREA UPLOAD / DRAG & DROP */}
      <div
        className={`import-dropzone ${isDragging ? "is-dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".docx,.pdf,.txt,.xlsx,.xls,.csv"
          onChange={handleFileChange}
          hidden
        />

        <div className="import-dropzone-icon">
          <Icon name="upload" />
        </div>

        <div className="import-dropzone-copy">
          <strong>
            {isUploading
              ? "Membaca & mengekstrak isi dokumen..."
              : fileName
                ? `File dimuat: ${fileName} (${fileFormat})`
                : "Seret & lepas file soal ke sini, atau klik untuk memilih file"}
          </strong>
          <span>
            Format didukung: DOCX (Word), PDF, TXT, dan XLSX / CSV (maks. 10 MB)
          </span>
        </div>

        <div className="import-dropzone-actions">
          <button
            type="button"
            className="view-button"
            onClick={(e) => {
              e.stopPropagation();
              setShowGuide((prev) => !prev);
            }}
          >
            {showGuide ? "Tutup Panduan Format" : "Lihat Panduan Format"}
          </button>

          <button
            type="button"
            className="view-button"
            onClick={(e) => {
              e.stopPropagation();
              downloadTemplateTxt();
            }}
          >
            <Icon name="download" />
            Unduh Contoh TXT
          </button>
        </div>
      </div>

      {showGuide && (
        <div className="import-guide-box">
          <div>
            <strong>Format Standar (DOCX / PDF / TXT)</strong>
            <pre>{`Q1: Pertanyaan soal ujian...
A. Pilihan A
B. Pilihan B
C. Pilihan C
D. Pilihan D
E. Pilihan E
Kunci Jawaban: B
Bobot: 2
Pembahasan: Penjelasan jawaban...`}</pre>
            <small>
              Untuk file Word (DOCX), kunci juga terbaca otomatis jika opsi
              benar ditebalkan/digarisbawahi, ditandai <code>*</code> /{" "}
              <code>(Benar)</code>, atau diletakkan di bagian{" "}
              <code>KUNCI JAWABAN</code> pada akhir dokumen.
            </small>
          </div>

          <div>
            <strong>Format Alternatif &amp; Spreadsheet (XLSX)</strong>
            <pre>{`Q1> Pertanyaan soal ujian...
A>: Pilihan A
B>: Pilihan B
C>: Pilihan C
D>: Pilihan D
E>: Pilihan E
PT>: 2
K>: B`}</pre>
            <small>
              Untuk file XLSX/Excel, gunakan kolom header: <code>Pertanyaan</code>,{" "}
              <code>A</code>, <code>B</code>, <code>C</code>, <code>D</code>,{" "}
              <code>E</code>, <code>Kunci</code>, <code>Bobot</code>,{" "}
              <code>Pembahasan</code>.
            </small>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="import-alert import-alert-error" role="alert">
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div className="import-alert import-alert-info" role="status">
          {infoMsg}
        </div>
      )}

      {hasUploaded && (
        <div className="import-preview-section">
          {/* RINGKASAN HASIL KONVERSI */}
          <div className="import-summary-grid">
            <div className="import-summary-card is-success">
              <span>Berhasil Dikonversi</span>
              <strong>{stats.totalBerhasil}</strong>
            </div>

            <div className="import-summary-card is-danger">
              <span>Gagal Dibaca</span>
              <strong>{stats.totalGagal}</strong>
            </div>

            <div className="import-summary-card is-warning">
              <span>Belum Ada Kunci</span>
              <strong>{stats.totalTanpaKunci}</strong>
            </div>

            <div className="import-summary-card is-review">
              <span>Perlu Diperiksa</span>
              <strong>{stats.totalPerluDiperiksa}</strong>
            </div>
          </div>

          {/* BLOK GAGAL DIBACA */}
          {gagalList.length > 0 && (
            <div className="import-failed-box">
              <strong>
                <Icon name="alert" /> {gagalList.length} Blok Soal Gagal Dibaca
              </strong>
              <ul>
                {gagalList.map((g, idx) => (
                  <li key={idx}>
                    <b>Soal {g.nomor}:</b> {g.alasan}{" "}
                    <small>({g.cuplikan})</small>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* TOOLBAR PREVIEW & PENGATURAN */}
          <div className="import-preview-toolbar">
            <div className="import-filter-pills">
              <button
                type="button"
                className={filterMode === "semua" ? "active" : ""}
                onClick={() => setFilterMode("semua")}
              >
                Semua ({soalList.length})
              </button>
              <button
                type="button"
                className={filterMode === "valid" ? "active" : ""}
                onClick={() => setFilterMode("valid")}
              >
                Siap Simpan ({soalList.length - stats.totalPerluDiperiksa})
              </button>
              <button
                type="button"
                className={filterMode === "perlu-diperiksa" ? "active" : ""}
                onClick={() => setFilterMode("perlu-diperiksa")}
              >
                Perlu Diperiksa ({stats.totalPerluDiperiksa})
              </button>
              {stats.totalDuplikat > 0 && (
                <button
                  type="button"
                  className={filterMode === "duplikat" ? "active" : ""}
                  onClick={() => setFilterMode("duplikat")}
                >
                  Duplikat ({stats.totalDuplikat})
                </button>
              )}
            </div>

            <div className="import-bulk-actions">
              <button
                type="button"
                className="view-button"
                onClick={() => selectAll(true)}
              >
                Pilih Semua
              </button>
              <button
                type="button"
                className="view-button"
                onClick={selectOnlyValid}
              >
                Pilih yang Valid
              </button>
              {stats.totalDuplikat > 0 && (
                <button
                  type="button"
                  className="view-button"
                  onClick={uncheckDuplicates}
                >
                  Lewati Duplikat
                </button>
              )}
              <button
                type="button"
                className="view-button"
                onClick={() => selectAll(false)}
              >
                Batal Pilih
              </button>
              <button
                type="button"
                className="add-button import-manual-btn"
                onClick={handleAddManualSoal}
              >
                <Icon name="plus" />
                Tambah Manual
              </button>
            </div>
          </div>

          {/* ATUR BOBOT MASSAL */}
          {soalList.length > 0 && (
            <div className="import-weight-bar">
              <span>
                Terpilih: <strong>{stats.totalDipilih}</strong> dari{" "}
                <strong>{soalList.length}</strong> soal · Total Bobot Terpilih:{" "}
                <strong>{stats.totalBobotDipilih}</strong>
              </span>

              <div className="import-weight-control">
                <label htmlFor="bobot-massal">Atur Bobot Semua:</label>
                <input
                  id="bobot-massal"
                  type="number"
                  min={1}
                  step="0.5"
                  value={bobotMassal}
                  onChange={(e) => setBobotMassal(e.target.value)}
                />
                <button
                  type="button"
                  className="view-button"
                  onClick={applyBulkWeight}
                >
                  Terapkan
                </button>
              </div>
            </div>
          )}

          {/* DAFTAR PREVIEW SOAL */}
          <div className="import-soal-list">
            {filteredSoal.length === 0 ? (
              <p className="guru-panel-empty">
                Tidak ada soal pada filter ini.
              </p>
            ) : (
              filteredSoal.map((item) => {
                const indexInAll = soalList.findIndex((s) => s.id === item.id);
                return (
                  <article
                    key={item.id}
                    className={`import-soal-item ${
                      item.needsReview ? "has-warning" : ""
                    } ${!item.selected ? "is-unselected" : ""}`}
                  >
                    <div className="import-soal-top">
                      <label className="import-soal-check">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => toggleSelect(item.id)}
                        />
                        <span className="import-soal-num">
                          Soal #{indexInAll + 1}
                          {item.nomorAsli !== String(indexInAll + 1)
                            ? ` (Doc: ${item.nomorAsli})`
                            : ""}
                        </span>
                      </label>

                      <div className="import-soal-badges">
                        <span
                          className={`guru-badge guru-badge-${item.tipe}`}
                        >
                          {item.tipe === "pg" ? "Pilihan Ganda" : "Esai"}
                        </span>

                        {item.needsReview ? (
                          <span className="import-badge-warn">
                            Perlu Diperiksa
                          </span>
                        ) : (
                          <span className="import-badge-ok">Siap</span>
                        )}

                        {item.isDuplicate && (
                          <span className="import-badge-dup">
                            Duplikat #{item.duplicateOf}
                          </span>
                        )}
                      </div>

                      <div className="import-soal-controls">
                        <label className="import-inline-weight">
                          <span>Bobot:</span>
                          <input
                            type="number"
                            min={0.5}
                            step="0.5"
                            value={item.bobot}
                            onChange={(e) =>
                              handleWeightChange(item.id, e.target.value)
                            }
                          />
                        </label>

                        <button
                          type="button"
                          className="edit-button"
                          onClick={() => setEditingItem({ ...item })}
                        >
                          <Icon name="edit" />
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => handleDeleteSoal(item.id)}
                        >
                          <Icon name="trash" />
                          Hapus
                        </button>
                      </div>
                    </div>

                    <p className="import-soal-question">{item.pertanyaan}</p>

                    {item.tipe === "pg" && item.opsi.length > 0 && (
                      <ul className="import-soal-options">
                        {item.opsi.map((opt, oi) => (
                          <li
                            key={oi}
                            className={
                              item.jawabanBenar === oi ? "is-correct" : ""
                            }
                          >
                            <button
                              type="button"
                              className="import-option-btn"
                              onClick={() => handleQuickSelectKey(item.id, oi)}
                              title="Klik untuk menjadikan opsi ini sebagai kunci jawaban"
                            >
                              <span className="import-opt-letter">
                                {String.fromCharCode(65 + oi)}
                              </span>
                              <span>{opt}</span>
                              {item.jawabanBenar === oi ? (
                                <small>Kunci Benar</small>
                              ) : (
                                <small className="import-opt-set">
                                  Jadikan Kunci
                                </small>
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="import-soal-meta">
                      <span>
                        <strong>Kunci:</strong>{" "}
                        {item.tipe === "pg"
                          ? item.jawabanBenar >= 0
                            ? String.fromCharCode(65 + item.jawabanBenar)
                            : "Belum ditentukan"
                          : item.kunciJawaban || "Belum ditentukan"}
                      </span>

                      {item.pembahasan && (
                        <span>
                          <strong>Pembahasan:</strong> {item.pembahasan}
                        </span>
                      )}
                    </div>

                    {item.warnings.length > 0 && (
                      <div className="import-soal-warnings">
                        {item.warnings.map((warn, wi) => (
                          <span key={wi}>⚠ {warn}</span>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>

          {/* FORM TUJUAN SIMPAN KE MONGODB */}
          {soalList.length > 0 && (
            <div className="import-save-box">
              <div className="import-save-header">
                <h3>Simpan Soal ke Database Ujian CBT</h3>

                {existingAsesmen.length > 0 && (
                  <div className="tipe-pilihan">
                    <button
                      type="button"
                      className={saveMode === "baru" ? "tipe-aktif" : ""}
                      onClick={() => setSaveMode("baru")}
                    >
                      Buat Ujian Baru
                    </button>
                    <button
                      type="button"
                      className={saveMode === "gabung" ? "tipe-aktif" : ""}
                      onClick={() => setSaveMode("gabung")}
                    >
                      Tambahkan ke Ujian Ada
                    </button>
                  </div>
                )}
              </div>

              {saveMode === "baru" ? (
                <div className="import-exam-fields">
                  <div className="form-group">
                    <label>Judul Ujian / Asesmen *</label>
                    <input
                      type="text"
                      value={judul}
                      onChange={(e) => setJudul(e.target.value)}
                      placeholder="Contoh: UTS Pemrograman Web"
                    />
                  </div>

                  <div className="form-group">
                    <label>Kelas *</label>
                    {kelasList.length > 0 ? (
                      <select
                        value={kelas}
                        onChange={(e) => {
                          setKelas(e.target.value);
                          if (!guruMapel) {
                            setMataPelajaran("");
                          }
                        }}
                      >
                        <option value="">Pilih Kelas</option>
                        {kelasList.map((k) => (
                          <option key={k.namaKelas} value={k.namaKelas}>
                            {k.namaKelas} ({k.programKelas || "Reguler"})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={kelas}
                        onChange={(e) => setKelas(e.target.value)}
                        placeholder="Contoh: XII PPLG Reguler 1"
                      />
                    )}
                  </div>

                  <div className="form-group">
                    <label>Mata Pelajaran *</label>
                    {guruMapel ? (
                      <>
                        <input type="text" value={guruMapel} readOnly />
                        <small className="field-hint-text">
                          Mata pelajaran otomatis mengikuti akun guru Anda.
                        </small>
                      </>
                    ) : (
                      <select
                        value={mataPelajaran}
                        onChange={(e) => setMataPelajaran(e.target.value)}
                      >
                        <option value="">Pilih Mata Pelajaran</option>
                        {mapelOptions.map((namaMapel) => (
                          <option key={namaMapel} value={namaMapel}>
                            {namaMapel}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Durasi (menit)</label>
                    <input
                      type="number"
                      min={1}
                      value={durasi}
                      onChange={(e) => setDurasi(Number(e.target.value) || 60)}
                    />
                  </div>

                  <div className="form-group import-field-wide">
                    <label>Deskripsi (opsional)</label>
                    <input
                      type="text"
                      value={deskripsi}
                      onChange={(e) => setDeskripsi(e.target.value)}
                      placeholder="Instruksi pengerjaan ujian CBT"
                    />
                  </div>
                </div>
              ) : (
                <div className="form-group">
                  <label>Pilih Ujian Tujuan *</label>
                  <select
                    value={targetAsesmenId}
                    onChange={(e) => setTargetAsesmenId(e.target.value)}
                  >
                    {existingAsesmen.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.judul} — {a.mataPelajaran} ({a.kelas})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="import-save-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={onClose}
                  disabled={isSaving}
                >
                  Batalkan Proses Import
                </button>

                <button
                  type="button"
                  className="view-button"
                  disabled={isSaving || stats.totalDipilih === 0}
                  onClick={() => handleSaveImported(false)}
                >
                  {isSaving
                    ? "Menyimpan..."
                    : `Simpan Soal Terpilih (${stats.totalDipilih})`}
                </button>

                <button
                  type="button"
                  className="save-button"
                  disabled={isSaving || soalList.length === 0}
                  onClick={() => handleSaveImported(true)}
                >
                  <Icon name="check" />
                  {isSaving
                    ? "Menyimpan..."
                    : `Simpan Semua Soal (${soalList.length})`}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL EDIT SOAL HASIL IMPORT */}
      {editingItem && (
        <div
          className="guru-modal-backdrop"
          onClick={() => setEditingItem(null)}
        >
          <div className="guru-modal" onClick={(e) => e.stopPropagation()}>
            <div className="guru-modal-head">
              <div>
                <h2>Edit Soal #{editingItem.nomorAsli}</h2>
                <small>
                  Perbarui pertanyaan, pilihan jawaban, kunci, bobot, atau
                  pembahasan.
                </small>
              </div>
              <button
                type="button"
                className="close-form"
                onClick={() => setEditingItem(null)}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={saveEditedItem}
              className="guru-modal-body import-edit-form"
            >
              <div className="form-group">
                <label>Tipe Soal</label>
                <div className="tipe-pilihan">
                  {(["pg", "esai"] as ImportedQuestionType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={editingItem.tipe === t ? "tipe-aktif" : ""}
                      onClick={() =>
                        setEditingItem((prev) =>
                          prev
                            ? {
                                ...prev,
                                tipe: t,
                                opsi:
                                  t === "pg"
                                    ? prev.opsi.length >= 2
                                      ? prev.opsi
                                      : ["", "", "", ""]
                                    : [],
                                jawabanBenar:
                                  t === "pg"
                                    ? prev.jawabanBenar >= 0
                                      ? prev.jawabanBenar
                                      : 0
                                    : -1,
                              }
                            : null
                        )
                      }
                    >
                      {t === "pg" ? "Pilihan Ganda" : "Esai"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Pertanyaan</label>
                <textarea
                  rows={3}
                  value={editingItem.pertanyaan}
                  onChange={(e) =>
                    setEditingItem((prev) =>
                      prev ? { ...prev, pertanyaan: e.target.value } : null
                    )
                  }
                  required
                />
              </div>

              {editingItem.tipe === "pg" ? (
                <div className="form-group">
                  <label>Pilihan Jawaban &amp; Kunci Benar</label>
                  <div className="opsi-list">
                    {editingItem.opsi.map((opsi, oi) => (
                      <div className="opsi-item" key={oi}>
                        <label className="opsi-pilih">
                          <input
                            type="radio"
                            name="edit-jawaban-benar"
                            checked={editingItem.jawabanBenar === oi}
                            onChange={() =>
                              setEditingItem((prev) =>
                                prev ? { ...prev, jawabanBenar: oi } : null
                              )
                            }
                          />
                          <span className="opsi-label">
                            {String.fromCharCode(65 + oi)}
                          </span>
                        </label>

                        <input
                          type="text"
                          value={opsi}
                          onChange={(e) =>
                            setEditingItem((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    opsi: prev.opsi.map((o, idx) =>
                                      idx === oi ? e.target.value : o
                                    ),
                                  }
                                : null
                            )
                          }
                          placeholder={`Opsi ${String.fromCharCode(65 + oi)}`}
                        />

                        {editingItem.opsi.length > 2 && (
                          <button
                            type="button"
                            className="opsi-hapus"
                            onClick={() =>
                              setEditingItem((prev) => {
                                if (!prev) return null;
                                const nextOpsi = prev.opsi.filter(
                                  (_, idx) => idx !== oi
                                );
                                let nextJawaban = prev.jawabanBenar;
                                if (nextJawaban === oi) nextJawaban = 0;
                                else if (nextJawaban > oi) nextJawaban -= 1;
                                return {
                                  ...prev,
                                  opsi: nextOpsi,
                                  jawabanBenar: nextJawaban,
                                };
                              })
                            }
                          >
                            <Icon name="trash" />
                          </button>
                        )}
                      </div>
                    ))}

                    {editingItem.opsi.length < 5 && (
                      <button
                        type="button"
                        className="opsi-tambah"
                        onClick={() =>
                          setEditingItem((prev) =>
                            prev ? { ...prev, opsi: [...prev.opsi, ""] } : null
                          )
                        }
                      >
                        <Icon name="plus" />
                        Tambah Opsi
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="form-group">
                  <label>Kunci / Pedoman Jawaban Esai</label>
                  <input
                    type="text"
                    value={editingItem.kunciJawaban}
                    onChange={(e) =>
                      setEditingItem((prev) =>
                        prev ? { ...prev, kunciJawaban: e.target.value } : null
                      )
                    }
                    placeholder="Kunci jawaban singkat atau pedoman penskoran"
                  />
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label>Bobot Nilai</label>
                  <input
                    type="number"
                    min={0.5}
                    step="0.5"
                    value={editingItem.bobot}
                    onChange={(e) =>
                      setEditingItem((prev) =>
                        prev
                          ? { ...prev, bobot: Number(e.target.value) || 1 }
                          : null
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Pembahasan (opsional)</label>
                  <input
                    type="text"
                    value={editingItem.pembahasan}
                    onChange={(e) =>
                      setEditingItem((prev) =>
                        prev ? { ...prev, pembahasan: e.target.value } : null
                      )
                    }
                    placeholder="Penjelasan jawaban..."
                  />
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setEditingItem(null)}
                >
                  Batal
                </button>
                <button type="submit" className="save-button">
                  Simpan Perubahan Soal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
