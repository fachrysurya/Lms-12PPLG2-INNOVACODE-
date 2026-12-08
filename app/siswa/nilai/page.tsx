"use client";

import { useEffect, useState } from "react";

type NilaiItem = {
  id: string;
  kategori: "Tugas" | "Asesmen";
  tugasId: string;
  judulTugas: string;
  mataPelajaran: string;
  nilai: number;
  umpanBalik: string;
  dinilaiPada?: string;
};

type NilaiResponse = {
  success: boolean;
  message?: string;
  nilai?: NilaiItem[];
};

function formatAngka(nilai: number): string {
  return Number.isInteger(nilai) ? String(nilai) : nilai.toFixed(2);
}

function formatTanggal(value?: string): string {
  if (!value) return "-";

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
}

export default function NilaiSiswaPage() {
  const [nilai, setNilai] = useState<NilaiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/siswa/nilai", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const data: NilaiResponse = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Gagal mengambil data nilai.");
        }
        if (!controller.signal.aborted) {
          setNilai(Array.isArray(data.nilai) ? data.nilai : []);
          setError("");
        }
      })
      .catch((fetchError: unknown) => {
        if (controller.signal.aborted) return;
        console.error("GET NILAI SISWA ERROR:", fetchError);
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Gagal mengambil data nilai."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    const segarkan = () => {
      if (document.visibilityState === "visible") {
        setReloadKey((current) => current + 1);
      }
    };

    window.addEventListener("focus", segarkan);
    document.addEventListener("visibilitychange", segarkan);

    return () => {
      window.removeEventListener("focus", segarkan);
      document.removeEventListener("visibilitychange", segarkan);
    };
  }, []);

  return (
    <div className="management-page">
      <div className="management-header">
        <div>
          <h2>Nilai</h2>
          <p>
            Nilai tugas dan asesmen yang sudah dinilai otomatis atau diperbarui
            oleh guru.
          </p>
        </div>
        <button
          type="button"
          className="add-button"
          onClick={() => {
            setLoading(true);
            setReloadKey((current) => current + 1);
          }}
          disabled={loading}
        >
          {loading ? "Memuat..." : "Muat ulang"}
        </button>
      </div>

      {error && (
        <div className="management-message" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="dashboard-panel">
        <div className="dashboard-table">
          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Jenis</th>
                <th>Mata Pelajaran</th>
                <th>Judul</th>
                <th>Nilai</th>
                <th>Umpan Balik</th>
                <th>Tanggal Dinilai</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7}>Memuat nilai...</td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7}>Data nilai gagal dimuat.</td>
                </tr>
              ) : nilai.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    Belum ada nilai tugas atau asesmen yang tersedia.
                  </td>
                </tr>
              ) : (
                nilai.map((item, index) => (
                  <tr key={item.id || `${item.tugasId}-${index}`}>
                    <td>{index + 1}</td>
                    <td>
                      <span
                        className={`guru-tag ${
                          item.kategori === "Asesmen"
                            ? "guru-tag-asesmen"
                            : "guru-tag-tugas"
                        }`}
                      >
                        {item.kategori}
                      </span>
                    </td>
                    <td>{item.mataPelajaran || "-"}</td>
                    <td>{item.judulTugas}</td>
                    <td>
                      <strong>{formatAngka(item.nilai)}</strong>
                    </td>
                    <td>{item.umpanBalik || "-"}</td>
                    <td>{formatTanggal(item.dinilaiPada)}</td>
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
