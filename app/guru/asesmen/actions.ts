"use server";

import { revalidatePath } from "next/cache";
import { connectDB } from "../../../lib/mongodb";
import Asesmen, {
  JenisAsesmen,
  ISoalAsesmen,
} from "../../../models/Asesmen";
import {
  getAuthenticatedGuruContext,
  isOwnedByGuru,
} from "../../../lib/guruAuth";

function bersihkan(value: FormDataEntryValue | null): string {
  return String(value || "").trim();
}

function validJenis(value: string): JenisAsesmen {
  return value === "pg" ? "pg" : "esai";
}

function parseSoal(raw: string): ISoalAsesmen[] {
  if (!raw) {
    return [];
  }

  try {
    const data = JSON.parse(raw);

    if (!Array.isArray(data)) {
      return [];
    }

    return data
      .map((item) => {
        const rawOpsi: { text: string; idx: number }[] = Array.isArray(
          item?.opsi
        )
          ? item.opsi.map((o: unknown, idx: number) => ({
              text: String(o || "").trim(),
              idx,
            }))
          : [];
        const filteredOpsi = rawOpsi.filter((o) => Boolean(o.text));
        const rawJawaban = Number(item?.jawabanBenar);
        const jawabanBenar = Number.isInteger(rawJawaban)
          ? filteredOpsi.findIndex((o) => o.idx === rawJawaban)
          : -1;

        const rawBobot = Number(item?.bobot);
        const bobot =
          Number.isFinite(rawBobot) && rawBobot > 0 ? rawBobot : 1;
        const opsi = filteredOpsi.map((o) => o.text);
        const tipe: JenisAsesmen =
          item?.tipe === "pg" || item?.tipe === "esai"
            ? item.tipe
            : opsi.length >= 2
              ? "pg"
              : "esai";

        return {
          pertanyaan: String(item?.pertanyaan || "").trim(),
          tipe,
          opsi: tipe === "pg" ? opsi : [],
          jawabanBenar: tipe === "pg" ? jawabanBenar : -1,
          kunciJawaban: String(
            item?.kunciJawaban || ""
          ).trim(),
          bobot,
          pembahasan: String(item?.pembahasan || "").trim(),
        };
      })
      .filter((item) => item.pertanyaan);
  } catch {
    return [];
  }
}

export async function createAsesmen(formData: FormData) {
  try {
    const guru = await getAuthenticatedGuruContext();
    if (!guru) {
      return {
        success: false,
        message: "Akses ditolak. Hanya guru aktif yang dapat menambah asesmen.",
      };
    }

    await connectDB();

    const judul = bersihkan(formData.get("judul"));
    const deskripsi = bersihkan(formData.get("deskripsi"));
    const submittedMapel = bersihkan(formData.get("mataPelajaran"));
    const mataPelajaran = guru.mataPelajaran || submittedMapel;
    const kelas = bersihkan(formData.get("kelas"));
    const jenis = validJenis(bersihkan(formData.get("jenis")));

    const durasi = Number(formData.get("durasi") || 60);
    const poin = Number(formData.get("poin") || 100);

    const soal = parseSoal(bersihkan(formData.get("soal")));

    if (!judul || !mataPelajaran || !kelas) {
      return {
        success: false,
        message: "Judul, mata pelajaran, dan kelas wajib diisi.",
      };
    }

    if (soal.length === 0) {
      return {
        success: false,
        message: "Minimal harus ada satu soal.",
      };
    }

    if (jenis === "pg") {
      const pgKurangOpsi = soal.some(
        (s) =>
          (s.tipe ?? "pg") === "pg" &&
          (s.opsi.length < 2 ||
            s.jawabanBenar < 0 ||
            s.jawabanBenar >= s.opsi.length)
      );

      if (pgKurangOpsi) {
        return {
          success: false,
          message:
            "Setiap soal pilihan ganda wajib punya minimal 2 opsi dan satu jawaban benar.",
        };
      }
    }

    const totalBobot = soal.reduce(
      (sum, item) => sum + (item.bobot && item.bobot > 0 ? item.bobot : 1),
      0
    );

    await Asesmen.create({
      judul,
      deskripsi,
      mataPelajaran,
      kelas,
      jenis,
      durasi: Number.isFinite(durasi) ? durasi : 60,
      poin: Number.isFinite(poin) && poin > 0 ? poin : totalBobot || 100,
      soal,
      guruId: guru.id,
      guru: guru.nama,
      aktif: true,
    });

    revalidatePath("/guru/asesmen");
    revalidatePath("/siswa/asesment");

    return {
      success: true,
      message: `Asesmen berhasil ditambahkan (${soal.length} soal).`,
    };
  } catch (error) {
    console.error("CREATE ASESMEN ERROR:", error);

    return {
      success: false,
      message: "Gagal menambahkan asesmen.",
    };
  }
}

export async function updateAsesmen(formData: FormData) {
  try {
    const guru = await getAuthenticatedGuruContext();
    if (!guru) {
      return {
        success: false,
        message: "Akses ditolak. Hanya guru aktif yang dapat mengubah asesmen.",
      };
    }

    await connectDB();

    const id = bersihkan(formData.get("id"));

    const judul = bersihkan(formData.get("judul"));
    const deskripsi = bersihkan(formData.get("deskripsi"));
    const submittedMapel = bersihkan(formData.get("mataPelajaran"));
    const mataPelajaran = guru.mataPelajaran || submittedMapel;
    const kelas = bersihkan(formData.get("kelas"));
    const jenis = validJenis(bersihkan(formData.get("jenis")));

    const durasi = Number(formData.get("durasi") || 60);
    const poin = Number(formData.get("poin") || 100);

    const soal = parseSoal(bersihkan(formData.get("soal")));

    if (!id) {
      return {
        success: false,
        message: "ID asesmen tidak ditemukan.",
      };
    }

    if (!judul || !mataPelajaran || !kelas) {
      return {
        success: false,
        message: "Judul, mata pelajaran, dan kelas wajib diisi.",
      };
    }

    if (soal.length === 0) {
      return {
        success: false,
        message: "Minimal harus ada satu soal.",
      };
    }

    if (jenis === "pg") {
      const pgKurangOpsi = soal.some(
        (s) =>
          (s.tipe ?? "pg") === "pg" &&
          (s.opsi.length < 2 ||
            s.jawabanBenar < 0 ||
            s.jawabanBenar >= s.opsi.length)
      );

      if (pgKurangOpsi) {
        return {
          success: false,
          message:
            "Setiap soal pilihan ganda wajib punya minimal 2 opsi dan satu jawaban benar.",
        };
      }
    }

    const existing = await Asesmen.findById(id)
      .select("guruId guru mataPelajaran")
      .lean();

    if (!existing) {
      return {
        success: false,
        message: "Asesmen tidak ditemukan.",
      };
    }

    if (!isOwnedByGuru(existing, guru)) {
      return {
        success: false,
        message: "Akses ditolak. Anda hanya dapat mengubah asesmen Anda sendiri.",
      };
    }

    const totalBobot = soal.reduce(
      (sum, item) => sum + (item.bobot && item.bobot > 0 ? item.bobot : 1),
      0
    );

    await Asesmen.findByIdAndUpdate(
      id,
      {
        judul,
        deskripsi,
        mataPelajaran,
        kelas,
        jenis,
        durasi: Number.isFinite(durasi) ? durasi : 60,
        poin: Number.isFinite(poin) && poin > 0 ? poin : totalBobot || 100,
        soal,
        guruId: guru.id,
        guru: guru.nama,
      },
      { new: true }
    );

    revalidatePath("/guru/asesmen");
    revalidatePath("/siswa/asesment");

    return {
      success: true,
      message: "Asesmen berhasil diperbarui.",
    };
  } catch (error) {
    console.error("UPDATE ASESMEN ERROR:", error);

    return {
      success: false,
      message: "Gagal memperbarui asesmen.",
    };
  }
}

export async function deleteAsesmen(formData: FormData) {
  try {
    const guru = await getAuthenticatedGuruContext();
    if (!guru) {
      return {
        success: false,
        message: "Akses ditolak. Hanya guru aktif yang dapat menghapus asesmen.",
      };
    }

    await connectDB();

    const id = bersihkan(formData.get("id"));

    if (!id) {
      return {
        success: false,
        message: "ID asesmen tidak ditemukan.",
      };
    }

    const existing = await Asesmen.findById(id)
      .select("guruId guru mataPelajaran")
      .lean();

    if (!existing) {
      return {
        success: false,
        message: "Asesmen tidak ditemukan.",
      };
    }

    if (!isOwnedByGuru(existing, guru)) {
      return {
        success: false,
        message: "Akses ditolak. Anda hanya dapat menghapus asesmen Anda sendiri.",
      };
    }

    await Asesmen.findByIdAndDelete(id);

    revalidatePath("/guru/asesmen");
    revalidatePath("/siswa/asesment");

    return {
      success: true,
      message: "Asesmen berhasil dihapus.",
    };
  } catch (error) {
    console.error("DELETE ASESMEN ERROR:", error);

    return {
      success: false,
      message: "Gagal menghapus asesmen.",
    };
  }
}

export async function appendSoalAsesmen(formData: FormData) {
  try {
    const guru = await getAuthenticatedGuruContext();
    if (!guru) {
      return {
        success: false,
        message: "Akses ditolak. Hanya guru aktif yang dapat menambah soal.",
      };
    }

    await connectDB();

    const id = bersihkan(formData.get("id"));
    const soal = parseSoal(bersihkan(formData.get("soal")));

    if (!id) {
      return {
        success: false,
        message: "Pilih ujian tujuan terlebih dahulu.",
      };
    }

    if (soal.length === 0) {
      return {
        success: false,
        message: "Minimal harus ada satu soal yang dipilih untuk disimpan.",
      };
    }

    const existing = await Asesmen.findById(id);

    if (!existing) {
      return {
        success: false,
        message: "Asesmen tujuan tidak ditemukan.",
      };
    }

    if (!isOwnedByGuru(existing, guru)) {
      return {
        success: false,
        message: "Akses ditolak. Anda hanya dapat menambah soal ke asesmen Anda sendiri.",
      };
    }

    const invalidPg = soal.some(
      (s) =>
        (s.tipe ?? "pg") === "pg" &&
        (s.opsi.length < 2 ||
          s.jawabanBenar < 0 ||
          s.jawabanBenar >= s.opsi.length)
    );

    if (invalidPg) {
      return {
        success: false,
        message:
          "Setiap soal pilihan ganda wajib punya minimal 2 opsi dan satu jawaban benar.",
      };
    }

    existing.soal.push(...soal);
    await existing.save();

    revalidatePath("/guru/asesmen");
    revalidatePath("/siswa/asesment");

    return {
      success: true,
      message: `${soal.length} soal berhasil ditambahkan ke ujian "${existing.judul}".`,
    };
  } catch (error) {
    console.error("APPEND SOAL ASESMEN ERROR:", error);

    return {
      success: false,
      message: "Gagal menambahkan soal ke ujian.",
    };
  }
}