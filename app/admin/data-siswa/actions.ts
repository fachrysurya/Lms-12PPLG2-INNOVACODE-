"use server";

import { revalidatePath } from "next/cache";
import {
  normalizeEmail,
  validateEmailByRole,
} from "../../../lib/emailValidation";
import { connectDB } from "../../../lib/mongodb";
import Kelas from "../../../models/Kelas";
import Siswa from "../../../models/Siswa";

type SiswaData = {
  nama: string;
  nis: string;
  jenisKelamin: string;
  jurusan: string;
  kelas: string;
  email?: string;
  noTelepon?: string;
};

export async function createSiswa(formData: FormData) {
  try {
    await connectDB();

    const nama = String(
      formData.get("nama") || ""
    ).trim();

    const nis = String(
      formData.get("nis") || ""
    ).trim();

    const jenisKelamin = String(
      formData.get("jenisKelamin") || ""
    ).trim();

    const jurusan = String(formData.get("jurusan") || "").trim();
    const tingkat = String(formData.get("tingkat") || "").trim();
    const kelasId = String(formData.get("kelasId") || "").trim();

    const email = normalizeEmail(String(formData.get("email") || ""));

    const noTelepon = String(
      formData.get("noTelepon") || ""
    ).trim();

    const emailError = validateEmailByRole(email, "siswa");
    if (emailError) {
      return {
        success: false,
        message: emailError,
      };
    }

    if (!nama || !nis || !jenisKelamin || !jurusan || !tingkat || !kelasId) {
      return {
        success: false,
        message: "Semua data wajib diisi.",
      };
    }

    const kelas = await Kelas.findOne({
      _id: kelasId,
      tingkat,
      jurusan: jurusan === "PPLG" ? { $in: ["PPLG", "RPL"] } : jurusan,
    });

    if (!kelas) {
      return {
        success: false,
        message: "Pilih kelas yang sesuai dengan jurusan dan tingkat.",
      };
    }

    if (!/^\d{10}$/.test(nis)) {
      return {
        success: false,
        message: "NISN harus terdiri dari 10 angka.",
      };
    }

    const existingSiswa = await Siswa.findOne({ nis });

    if (existingSiswa) {
      return {
        success: false,
        message: "NISN sudah digunakan.",
      };
    }

    const existingEmail = await Siswa.findOne({ email });
    if (existingEmail) {
      return {
        success: false,
        message: "Email sudah digunakan oleh akun lain.",
      };
    }

    await Siswa.create({
      nama,
      nis,
      jenisKelamin,
      jurusan,
      kelas: kelas.namaKelas,
      email,
      noTelepon,
      aktif: true,
    });

    revalidatePath("/admin/data-siswa");
    revalidatePath("/admin/manajemen-kelas");

    return {
      success: true,
      message: "Data siswa berhasil ditambahkan.",
    };
  } catch (error) {
    console.error("CREATE SISWA ERROR:", error);

    return {
      success: false,
      message: "Gagal menambahkan data siswa.",
    };
  }
}

export async function updateSiswa(formData: FormData) {
  try {
    await connectDB();

    const id = String(
      formData.get("id") || ""
    );

    const nama = String(
      formData.get("nama") || ""
    ).trim();

    const nis = String(
      formData.get("nis") || ""
    ).trim();

    const jenisKelamin = String(
      formData.get("jenisKelamin") || ""
    ).trim();

    const jurusan = String(formData.get("jurusan") || "").trim();
    const tingkat = String(formData.get("tingkat") || "").trim();
    const kelasId = String(formData.get("kelasId") || "").trim();

    const email = normalizeEmail(String(formData.get("email") || ""));

    const noTelepon = String(
      formData.get("noTelepon") || ""
    ).trim();

    const emailError = validateEmailByRole(email, "siswa");
    if (emailError) {
      return {
        success: false,
        message: emailError,
      };
    }

    if (
      !id ||
      !nama ||
      !nis ||
      !jenisKelamin ||
      !jurusan ||
      !tingkat ||
      !kelasId
    ) {
      return {
        success: false,
        message: "Semua data wajib diisi.",
      };
    }

    const kelas = await Kelas.findOne({
      _id: kelasId,
      tingkat,
      jurusan: jurusan === "PPLG" ? { $in: ["PPLG", "RPL"] } : jurusan,
    });

    if (!kelas) {
      return {
        success: false,
        message: "Pilih kelas yang sesuai dengan jurusan dan tingkat.",
      };
    }

    if (!/^\d{10}$/.test(nis)) {
      return {
        success: false,
        message: "NISN harus terdiri dari 10 angka.",
      };
    }

    const existingSiswa = await Siswa.findOne({
      nis,
      _id: { $ne: id },
    });

    if (existingSiswa) {
      return {
        success: false,
        message: "NISN sudah digunakan.",
      };
    }

    const existingEmail = await Siswa.findOne({
      email,
      _id: { $ne: id },
    });
    if (existingEmail) {
      return {
        success: false,
        message: "Email sudah digunakan oleh akun lain.",
      };
    }

    const updateData: SiswaData = {
      nama,
      nis,
      jenisKelamin,
      jurusan,
      kelas: kelas.namaKelas,
      email,
      noTelepon,
    };

    const updatedSiswa = await Siswa.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
      }
    );

    if (!updatedSiswa) {
      return {
        success: false,
        message: "Data siswa tidak ditemukan.",
      };
    }

    revalidatePath("/admin/data-siswa");
    revalidatePath("/admin/manajemen-kelas");

    return {
      success: true,
      message: "Data siswa berhasil diperbarui.",
    };
  } catch (error) {
    console.error("UPDATE SISWA ERROR:", error);

    return {
      success: false,
      message: "Gagal memperbarui data siswa.",
    };
  }
}

export async function deleteSiswa(formData: FormData) {
  try {
    await connectDB();

    const id = String(
      formData.get("id") || ""
    );

    if (!id) {
      return {
        success: false,
        message: "ID siswa tidak ditemukan.",
      };
    }

    const deletedSiswa = await Siswa.findByIdAndDelete(id);

    if (!deletedSiswa) {
      return {
        success: false,
        message: "Data siswa tidak ditemukan.",
      };
    }

    revalidatePath("/admin/data-siswa");

    return {
      success: true,
      message: "Data siswa berhasil dihapus.",
    };
  } catch (error) {
    console.error("DELETE SISWA ERROR:", error);

    return {
      success: false,
      message: "Gagal menghapus data siswa.",
    };
  }
}
