import Kelas from "../models/Kelas";
import { inferJurusanFromNamaKelas, normalizeJurusan } from "./akademik";

type RawKelas = {
  _id: { toString(): string };
  namaKelas?: string;
  nama_kelas?: string;
  tingkat?: string;
  jurusan?: string;
};

/**
 * Mencari dokumen Kelas berdasarkan ID dan memvalidasi tingkat serta jurusan,
 * termasuk mendukung dokumen Kelas lama yang memakai field nama_kelas.
 */
export async function findMatchingKelas(
  kelasId: string,
  jurusan: string,
  tingkat: string
): Promise<{ namaKelas: string; jurusan: string } | null> {
  if (!kelasId || !jurusan || !tingkat) return null;

  const raw = (await Kelas.findById(kelasId).lean()) as RawKelas | null;
  if (!raw) return null;

  const namaKelas = String(raw.namaKelas || raw.nama_kelas || "").trim();
  const kelasJurusan = raw.jurusan
    ? normalizeJurusan(raw.jurusan)
    : inferJurusanFromNamaKelas(namaKelas);
  const targetJurusan = normalizeJurusan(jurusan);

  if (
    !namaKelas ||
    String(raw.tingkat || "").trim() !== tingkat.trim() ||
    kelasJurusan !== targetJurusan
  ) {
    return null;
  }

  return { namaKelas, jurusan: kelasJurusan };
}
