"use server";

import { revalidatePath } from "next/cache";
import { connectDB } from "../../../lib/mongodb";
import {
  isJurusanValid,
  isProgramKelasValid,
  normalizeJurusan,
} from "../../../lib/akademik";
import Kelas from "../../../models/Kelas";
import Siswa from "../../../models/Siswa";
import User from "../../../models/User";

export async function createKelas(formData: FormData) {
  try {
    await connectDB();

    const namaKelas = String(
      formData.get("namaKelas") || ""
    ).trim();

    const tingkat = String(
      formData.get("tingkat") || ""
    ).trim();

    const jurusan = normalizeJurusan(
      String(formData.get("jurusan") || "")
    );

    const programKelas = String(
      formData.get("programKelas") || "Reguler"
    ).trim();

    const waliKelas = String(
      formData.get("waliKelas") || ""
    ).trim();

    if (
      !namaKelas ||
      !tingkat ||
      !jurusan ||
      !programKelas ||
      !waliKelas
    ) {
      return {
        success: false,
        message: "Semua data wajib diisi.",
      };
    }

    if (!isJurusanValid(jurusan)) {
      return {
        success: false,
        message: "Jurusan tidak valid. Pilih PPLG, MPLB, TJKT, DKV, BDR, atau Perhotelan.",
      };
    }

    if (!isProgramKelasValid(programKelas)) {
      return {
        success: false,
        message: "Program kelas harus Reguler atau Plus.",
      };
    }

    const existingKelas = await Kelas.findOne({
      namaKelas,
    });

    if (existingKelas) {
      return {
        success: false,
        message: "Nama kelas sudah digunakan.",
      };
    }

    await Kelas.create({
      namaKelas,
      tingkat,
      jurusan,
      programKelas,
      waliKelas,
      aktif: true,
    });

    revalidatePath("/admin/manajemen-kelas");

    return {
      success: true,
      message: "Kelas berhasil ditambahkan.",
    };
  } catch (error) {
    console.error("CREATE KELAS ERROR:", error);

    return {
      success: false,
      message: "Gagal menambahkan kelas.",
    };
  }
}

export async function updateKelas(formData: FormData) {
  try {
    await connectDB();

    const id = String(
      formData.get("id") || ""
    );

    const namaKelas = String(
      formData.get("namaKelas") || ""
    ).trim();

    const tingkat = String(
      formData.get("tingkat") || ""
    ).trim();

    const jurusan = normalizeJurusan(
      String(formData.get("jurusan") || "")
    );

    const programKelas = String(
      formData.get("programKelas") || "Reguler"
    ).trim();

    const waliKelas = String(
      formData.get("waliKelas") || ""
    ).trim();

    if (
      !id ||
      !namaKelas ||
      !tingkat ||
      !jurusan ||
      !programKelas ||
      !waliKelas
    ) {
      return {
        success: false,
        message: "Semua data wajib diisi.",
      };
    }

    if (!isJurusanValid(jurusan)) {
      return {
        success: false,
        message: "Jurusan tidak valid. Pilih PPLG, MPLB, TJKT, DKV, BDR, atau Perhotelan.",
      };
    }

    if (!isProgramKelasValid(programKelas)) {
      return {
        success: false,
        message: "Program kelas harus Reguler atau Plus.",
      };
    }

    const existingKelas = await Kelas.findOne({
      namaKelas,
      _id: { $ne: id },
    });

    if (existingKelas) {
      return {
        success: false,
        message: "Nama kelas sudah digunakan.",
      };
    }

    const kelasSebelumnya = await Kelas.findById(id).lean();
    if (!kelasSebelumnya) {
      return {
        success: false,
        message: "Data kelas tidak ditemukan.",
      };
    }

    const updatedKelas = await Kelas.findByIdAndUpdate(
      id,
      {
        namaKelas,
        tingkat,
        jurusan,
        programKelas,
        waliKelas,
      },
      { new: true }
    );

    if (!updatedKelas) {
      return {
        success: false,
        message: "Data kelas tidak ditemukan.",
      };
    }

    if (
      kelasSebelumnya &&
      (kelasSebelumnya.namaKelas !== namaKelas ||
        kelasSebelumnya.jurusan !== jurusan)
    ) {
      await User.updateMany(
        {
          role: "siswa",
          kelas: kelasSebelumnya.namaKelas,
          jurusan: kelasSebelumnya.jurusan,
        },
        { $set: { kelas: namaKelas, jurusan } }
      );

      if (kelasSebelumnya.namaKelas !== namaKelas) {
        await Siswa.updateMany(
          { kelas: kelasSebelumnya.namaKelas },
          { $set: { kelas: namaKelas } }
        );
      }
    }

    revalidatePath("/admin/manajemen-kelas");
    revalidatePath("/admin/manajemen-user");

    return {
      success: true,
      message: "Kelas berhasil diperbarui.",
    };
  } catch (error) {
    console.error("UPDATE KELAS ERROR:", error);

    return {
      success: false,
      message: "Gagal memperbarui kelas.",
    };
  }
}

export async function deleteKelas(formData: FormData) {
  try {
    await connectDB();

    const id = String(
      formData.get("id") || ""
    );

    if (!id) {
      return {
        success: false,
        message: "ID kelas tidak ditemukan.",
      };
    }

    const kelas = await Kelas.findById(id);
    if (!kelas) {
      return {
        success: false,
        message: "Data kelas tidak ditemukan.",
      };
    }

    const [jumlahAkunSiswa, jumlahDataSiswa] = await Promise.all([
      User.countDocuments({
        role: "siswa",
        kelas: kelas.namaKelas,
        jurusan: kelas.jurusan,
      }),
      Siswa.countDocuments({ kelas: kelas.namaKelas }),
    ]);

    if (jumlahAkunSiswa > 0 || jumlahDataSiswa > 0) {
      return {
        success: false,
        message: "Kelas masih memiliki siswa. Pindahkan siswa terlebih dahulu.",
      };
    }

    const deletedKelas =
      await Kelas.findByIdAndDelete(id);

    if (!deletedKelas) {
      return {
        success: false,
        message: "Data kelas tidak ditemukan.",
      };
    }

    revalidatePath("/admin/manajemen-kelas");
    revalidatePath("/admin/manajemen-user");

    return {
      success: true,
      message: "Kelas berhasil dihapus.",
    };
  } catch (error) {
    console.error("DELETE KELAS ERROR:", error);

    return {
      success: false,
      message: "Gagal menghapus kelas.",
    };
  }
}