import { getSession } from "./auth";
import { connectDB } from "./mongodb";
import User from "../models/User";

export type GuruContext = {
  id: string;
  nama: string;
  username: string;
  mataPelajaran: string;
};

/**
 * Mengambil konteks guru aktif yang terverifikasi dari session + MongoDB.
 * Mengembalikan null bila user belum login, bukan role guru, atau akun nonaktif.
 */
export async function getAuthenticatedGuruContext(): Promise<GuruContext | null> {
  const session = await getSession();
  if (!session || session.role !== "guru") {
    return null;
  }

  await connectDB();

  const user = session.id
    ? await User.findById(session.id)
        .select("nama username role aktif mataPelajaran")
        .lean()
    : await User.findOne({ username: session.username })
        .select("nama username role aktif mataPelajaran")
        .lean();

  if (!user || !user.aktif || user.role !== "guru") {
    return null;
  }

  return {
    id: user._id.toString(),
    nama: String(user.nama || "").trim(),
    username: String(user.username || "").trim(),
    mataPelajaran: String(user.mataPelajaran || "").trim(),
  };
}

/**
 * Filter query MongoDB untuk memastikan setiap guru hanya melihat dan mengelola
 * materi, tugas, serta asesmen miliknya sendiri sesuai mata pelajaran yang diampu.
 */
export function buildGuruOwnershipFilter(guru: GuruContext): Record<string, unknown> {
  const orClauses: Record<string, unknown>[] = [{ guruId: guru.id }];

  if (guru.nama) {
    if (guru.mataPelajaran) {
      orClauses.push({
        guru: guru.nama,
        mataPelajaran: guru.mataPelajaran,
      });
    } else {
      orClauses.push({ guru: guru.nama });
    }
  }

  return { $or: orClauses };
}

/**
 * Mengecek apakah dokumen Materi / Tugas / Asesmen dimiliki oleh guru yang login.
 */
export function isOwnedByGuru(
  doc: { guruId?: string; guru?: string; mataPelajaran?: string },
  guru: GuruContext
): boolean {
  const docGuruId = String(doc.guruId || "").trim();
  if (docGuruId) {
    return docGuruId === guru.id;
  }

  const docGuru = String(doc.guru || "").trim();
  if (!docGuru || docGuru !== guru.nama) {
    return false;
  }

  if (guru.mataPelajaran) {
    return String(doc.mataPelajaran || "").trim() === guru.mataPelajaran;
  }

  return true;
}
