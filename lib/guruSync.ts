import { revalidatePath } from "next/cache";
import {
  buildKodeMapel,
  MASTER_MATA_PELAJARAN,
} from "./akademik";
import Guru from "../models/Guru";
import MataPelajaran from "../models/MataPelajaran";
import User from "../models/User";

type SyncGuruParams = {
  userId: string;
  nama: string;
  email: string;
  nip?: string;
  noTelepon?: string;
  mataPelajaran: string;
  mataPelajaranId?: string;
  aktif: boolean;
  previousNama?: string;
  previousEmail?: string;
};

/**
 * Menyinkronkan data guru ke koleksi `Guru` (Data Guru) dan `MataPelajaran`
 * dalam satu alur maju agar Admin tidak perlu menginput ulang di menu terpisah.
 */
export async function syncGuruProfileAndMapel(params: SyncGuruParams) {
  const {
    userId,
    nama,
    email,
    nip,
    noTelepon,
    mataPelajaran,
    mataPelajaranId,
    aktif,
    previousNama,
    previousEmail,
  } = params;

  const cleanNip = (nip || "").trim();
  const cleanPhone = (noTelepon || "").trim();
  const cleanMapel = mataPelajaran.trim();

  // 1. Sinkronkan ke koleksi Guru (Data Guru)
  const searchOr: Record<string, unknown>[] = [];
  if (userId) searchOr.push({ userId });
  if (email) searchOr.push({ email });
  if (previousEmail && previousEmail !== email) {
    searchOr.push({ email: previousEmail });
  }

  const existingGuru = searchOr.length
    ? await Guru.findOne({ $or: searchOr })
    : null;

  if (existingGuru) {
    existingGuru.userId = userId || existingGuru.userId;
    existingGuru.nama = nama;
    existingGuru.email = email;
    existingGuru.mataPelajaran = cleanMapel;
    existingGuru.aktif = aktif;
    if (cleanNip) existingGuru.nip = cleanNip;
    if (cleanPhone) existingGuru.noTelepon = cleanPhone;
    await existingGuru.save();
  } else {
    await Guru.create({
      userId,
      nama,
      nip: cleanNip || "-",
      email,
      noTelepon: cleanPhone || "-",
      mataPelajaran: cleanMapel,
      aktif,
    });
  }

  // 2. Sinkronkan ke koleksi MataPelajaran (Data Mata Pelajaran)
  if (cleanMapel) {
    if (mataPelajaranId) {
      await MataPelajaran.findByIdAndUpdate(mataPelajaranId, {
        $set: { guruPengampu: nama, aktif: true },
      });
    } else {
      const existingMapel =
        (previousNama
          ? await MataPelajaran.findOne({
              namaMapel: cleanMapel,
              guruPengampu: previousNama,
            })
          : null) ||
        (await MataPelajaran.findOne({ namaMapel: cleanMapel }));

      if (existingMapel) {
        existingMapel.guruPengampu = nama;
        await existingMapel.save();
      } else {
        const master = MASTER_MATA_PELAJARAN.find(
          (item) => item.namaMapel === cleanMapel
        );
        if (master) {
          const programKelas = master.khususPlus ? "Plus" : "Reguler & Plus";
          const kodeMapel = buildKodeMapel({
            master,
            jurusan: master.jurusan,
            programKelas,
          });
          const duplicateKode = await MataPelajaran.findOne({ kodeMapel });
          if (duplicateKode) {
            duplicateKode.guruPengampu = nama;
            await duplicateKode.save();
          } else {
            await MataPelajaran.create({
              namaMapel: master.namaMapel,
              kodeMapel,
              kelompok: master.kelompok,
              jurusan: master.jurusan,
              programKelas,
              guruPengampu: nama,
              aktif: true,
            });
          }
        }
      }
    }
  }
}

export async function removeSyncedGuruByUser(
  userId: string,
  email?: string
) {
  const orClauses: Record<string, unknown>[] = [];
  if (userId) orClauses.push({ userId });
  if (email) orClauses.push({ email });
  if (orClauses.length > 0) {
    await Guru.deleteMany({ $or: orClauses });
  }
}

export async function removeSyncedUserByGuru(
  userId?: string,
  email?: string
) {
  if (userId) {
    await User.findOneAndDelete({ _id: userId, role: "guru" });
    return;
  }
  if (email) {
    await User.findOneAndDelete({ email, role: "guru" });
  }
}

export function revalidateAdminGuruPaths() {
  revalidatePath("/admin/manajemen-user");
  revalidatePath("/admin/data-guru");
  revalidatePath("/admin/mata-pelajaran");
  revalidatePath("/admin/manajemen-kelas");
}
