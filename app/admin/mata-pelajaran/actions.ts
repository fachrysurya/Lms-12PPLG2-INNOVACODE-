"use server";

import { revalidatePath } from "next/cache";
import { connectDB } from "../../../lib/mongodb";
import {
  buildKodeMapel,
  findMasterMapel,
  normalizeJurusan,
} from "../../../lib/akademik";
import MataPelajaran from "../../../models/MataPelajaran";

type MataPelajaranData = {
  namaMapel: string;
  kodeMapel: string;
  kelompok: string;
  jurusan: string;
  programKelas: string;
  guruPengampu: string;
};

export async function createMataPelajaran(formData: FormData) {
  try {
    await connectDB();

    const namaMapel = String(formData.get("namaMapel") || "").trim();
    const kelompok = String(formData.get("kelompok") || "").trim();
    const jurusan = normalizeJurusan(
      String(formData.get("jurusan") || "Semua Jurusan")
    );
    const programKelas = String(
      formData.get("programKelas") || "Reguler & Plus"
    ).trim();
    const guruPengampu = String(formData.get("guruPengampu") || "").trim();

    if (!namaMapel || !kelompok || !jurusan || !programKelas || !guruPengampu) {
      return {
        success: false,
        message: "Semua data wajib diisi.",
      };
    }

    const masterMapel = findMasterMapel({
      namaMapel,
      jurusan,
      kelompok,
      programKelas,
    });

    if (!masterMapel) {
      return {
        success: false,
        message:
          "Mata pelajaran harus dipilih dari daftar resmi sesuai jurusan, kelompok, dan program kelas.",
      };
    }

    const kodeMapel = buildKodeMapel({
      master: masterMapel,
      jurusan,
      programKelas,
    });

    const existingMapel = await MataPelajaran.findOne({
      $or: [
        { kodeMapel },
        {
          namaMapel: masterMapel.namaMapel,
          jurusan,
          programKelas,
        },
      ],
    });

    if (existingMapel) {
      return {
        success: false,
        message:
          "Mata pelajaran untuk jurusan dan program kelas tersebut sudah tersedia.",
      };
    }

    await MataPelajaran.create({
      namaMapel: masterMapel.namaMapel,
      kodeMapel,
      kelompok: masterMapel.kelompok,
      jurusan,
      programKelas,
      guruPengampu,
      aktif: true,
    });

    revalidatePath("/admin/mata-pelajaran");
    revalidatePath("/kurikulum/mata-pelajaran");
    revalidatePath("/kepala-sekolah/mata-pelajaran");

    return {
      success: true,
      message: "Mata pelajaran berhasil ditambahkan.",
    };
  } catch (error) {
    console.error("CREATE MATA PELAJARAN ERROR:", error);

    return {
      success: false,
      message: "Gagal menambahkan mata pelajaran.",
    };
  }
}

export async function updateMataPelajaran(formData: FormData) {
  try {
    await connectDB();

    const id = String(formData.get("id") || "");
    const namaMapel = String(formData.get("namaMapel") || "").trim();
    const kelompok = String(formData.get("kelompok") || "").trim();
    const jurusan = normalizeJurusan(
      String(formData.get("jurusan") || "Semua Jurusan")
    );
    const programKelas = String(
      formData.get("programKelas") || "Reguler & Plus"
    ).trim();
    const guruPengampu = String(formData.get("guruPengampu") || "").trim();

    if (
      !id ||
      !namaMapel ||
      !kelompok ||
      !jurusan ||
      !programKelas ||
      !guruPengampu
    ) {
      return {
        success: false,
        message: "Semua data wajib diisi.",
      };
    }

    const masterMapel = findMasterMapel({
      namaMapel,
      jurusan,
      kelompok,
      programKelas,
    });

    if (!masterMapel) {
      return {
        success: false,
        message:
          "Mata pelajaran harus dipilih dari daftar resmi sesuai jurusan, kelompok, dan program kelas.",
      };
    }

    const kodeMapel = buildKodeMapel({
      master: masterMapel,
      jurusan,
      programKelas,
    });

    const existingMapel = await MataPelajaran.findOne({
      $or: [
        { kodeMapel },
        {
          namaMapel: masterMapel.namaMapel,
          jurusan,
          programKelas,
        },
      ],
      _id: { $ne: id },
    });

    if (existingMapel) {
      return {
        success: false,
        message:
          "Mata pelajaran untuk jurusan dan program kelas tersebut sudah tersedia.",
      };
    }

    const updateData: MataPelajaranData = {
      namaMapel: masterMapel.namaMapel,
      kodeMapel,
      kelompok: masterMapel.kelompok,
      jurusan,
      programKelas,
      guruPengampu,
    };

    const updatedMapel = await MataPelajaran.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    if (!updatedMapel) {
      return {
        success: false,
        message: "Mata pelajaran tidak ditemukan.",
      };
    }

    revalidatePath("/admin/mata-pelajaran");
    revalidatePath("/kurikulum/mata-pelajaran");
    revalidatePath("/kepala-sekolah/mata-pelajaran");

    return {
      success: true,
      message: "Mata pelajaran berhasil diperbarui.",
    };
  } catch (error) {
    console.error("UPDATE MATA PELAJARAN ERROR:", error);

    return {
      success: false,
      message: "Gagal memperbarui mata pelajaran.",
    };
  }
}

export async function deleteMataPelajaran(formData: FormData) {
  try {
    await connectDB();

    const id = String(formData.get("id") || "");

    if (!id) {
      return {
        success: false,
        message: "ID mata pelajaran tidak ditemukan.",
      };
    }

    const deletedMapel = await MataPelajaran.findByIdAndDelete(id);

    if (!deletedMapel) {
      return {
        success: false,
        message: "Mata pelajaran tidak ditemukan.",
      };
    }

    revalidatePath("/admin/mata-pelajaran");
    revalidatePath("/kurikulum/mata-pelajaran");
    revalidatePath("/kepala-sekolah/mata-pelajaran");

    return {
      success: true,
      message: "Mata pelajaran berhasil dihapus.",
    };
  } catch (error) {
    console.error("DELETE MATA PELAJARAN ERROR:", error);

    return {
      success: false,
      message: "Gagal menghapus mata pelajaran.",
    };
  }
}
