"use server";

import bcrypt from "bcryptjs";
import { getSession } from "../../../lib/auth";
import {
  normalizeEmail,
  validateEmailByRole,
} from "../../../lib/emailValidation";
import {
  removeSyncedUserByGuru,
  revalidateAdminGuruPaths,
  syncGuruProfileAndMapel,
} from "../../../lib/guruSync";
import { connectDB } from "../../../lib/mongodb";
import Guru from "../../../models/Guru";
import User from "../../../models/User";

export async function createGuru(formData: FormData) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return {
        success: false,
        message: "Akses ditolak. Hanya Admin yang dapat menambah data guru.",
      };
    }

    await connectDB();

    const nama = String(formData.get("nama") || "").trim();
    const username = String(formData.get("username") || "").trim();
    const password = String(formData.get("password") || "");
    const email = normalizeEmail(String(formData.get("email") || ""));
    const noTelepon = String(formData.get("noTelepon") || "").trim();
    const mataPelajaran = String(
      formData.get("mataPelajaran") || ""
    ).trim();
    const mataPelajaranId = String(
      formData.get("mataPelajaranId") || ""
    ).trim();
    const aktif = formData.get("aktif") !== "false";

    const emailError = validateEmailByRole(email, "guru");
    if (emailError) {
      return {
        success: false,
        message: emailError,
      };
    }

    if (
      !nama ||
      !username ||
      !password ||
      !noTelepon ||
      !mataPelajaran
    ) {
      return {
        success: false,
        message:
          "Nama, username, password, email, no. telepon, dan mata pelajaran wajib diisi.",
      };
    }

    if (password.length < 6) {
      return {
        success: false,
        message: "Password minimal 6 karakter.",
      };
    }

    const [existingGuruEmail, existingUser] = await Promise.all([
      Guru.findOne({ email }),
      User.findOne({ $or: [{ username }, { email }] }),
    ]);

    if (existingGuruEmail) {
      return {
        success: false,
        message: "Email sudah digunakan oleh guru lain.",
      };
    }

    if (existingUser) {
      return {
        success: false,
        message:
          existingUser.username === username
            ? "Username sudah digunakan oleh akun lain."
            : "Email sudah digunakan oleh akun lain.",
      };
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const createdUser = await User.create({
      nama,
      username,
      password: hashedPassword,
      email,
      role: "guru",
      mataPelajaran,
      aktif,
    });

    await syncGuruProfileAndMapel({
      userId: createdUser._id.toString(),
      nama,
      email,
      noTelepon,
      mataPelajaran,
      mataPelajaranId,
      aktif,
    });

    revalidateAdminGuruPaths();

    return {
      success: true,
      message:
        "Guru berhasil ditambahkan dan akun login serta mata pelajaran langsung tersinkron.",
    };
  } catch (error) {
    console.error("CREATE GURU ERROR:", error);

    return {
      success: false,
      message: "Gagal menambahkan data guru.",
    };
  }
}

export async function updateGuru(formData: FormData) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return {
        success: false,
        message: "Akses ditolak. Hanya Admin yang dapat mengubah data guru.",
      };
    }

    await connectDB();

    const id = String(formData.get("id") || "");
    const nama = String(formData.get("nama") || "").trim();
    const username = String(formData.get("username") || "").trim();
    const password = String(formData.get("password") || "");
    const email = normalizeEmail(String(formData.get("email") || ""));
    const noTelepon = String(formData.get("noTelepon") || "").trim();
    const mataPelajaran = String(
      formData.get("mataPelajaran") || ""
    ).trim();
    const mataPelajaranId = String(
      formData.get("mataPelajaranId") || ""
    ).trim();
    const hasAktif = formData.has("aktif");
    const aktif = formData.get("aktif") !== "false";

    const emailError = validateEmailByRole(email, "guru");
    if (emailError) {
      return {
        success: false,
        message: emailError,
      };
    }

    if (!id || !nama || !noTelepon || !mataPelajaran) {
      return {
        success: false,
        message: "Semua data wajib diisi.",
      };
    }

    if (password && password.length < 6) {
      return {
        success: false,
        message: "Password baru minimal 6 karakter.",
      };
    }

    const existingGuru = await Guru.findById(id);
    if (!existingGuru) {
      return {
        success: false,
        message: "Data guru tidak ditemukan.",
      };
    }

    const existingEmail = await Guru.findOne({
      email,
      _id: { $ne: id },
    });
    if (existingEmail) {
      return {
        success: false,
        message: "Email sudah digunakan oleh akun lain.",
      };
    }

    let linkedUser = existingGuru.userId
      ? await User.findById(existingGuru.userId)
      : await User.findOne({ email: existingGuru.email, role: "guru" });

    const nextAktif = hasAktif ? aktif : existingGuru.aktif;

    if (linkedUser) {
      const targetUsername = username || linkedUser.username;
      const duplicateUser = await User.findOne({
        $or: [{ username: targetUsername }, { email }],
        _id: { $ne: linkedUser._id },
      });
      if (duplicateUser) {
        return {
          success: false,
          message:
            duplicateUser.username === targetUsername
              ? "Username sudah digunakan oleh akun lain."
              : "Email sudah digunakan oleh akun lain.",
        };
      }

      linkedUser.nama = nama;
      linkedUser.username = targetUsername;
      linkedUser.email = email;
      linkedUser.mataPelajaran = mataPelajaran;
      linkedUser.aktif = nextAktif;
      if (password) {
        linkedUser.password = await bcrypt.hash(password, 10);
      }
      await linkedUser.save();
    } else if (username && password) {
      const duplicateUser = await User.findOne({
        $or: [{ username }, { email }],
      });
      if (duplicateUser) {
        return {
          success: false,
          message:
            duplicateUser.username === username
              ? "Username sudah digunakan oleh akun lain."
              : "Email sudah digunakan oleh akun lain.",
        };
      }

      linkedUser = await User.create({
        nama,
        username,
        password: await bcrypt.hash(password, 10),
        email,
        role: "guru",
        mataPelajaran,
        aktif: nextAktif,
      });
    }

    await syncGuruProfileAndMapel({
      userId: linkedUser ? linkedUser._id.toString() : existingGuru.userId || "",
      nama,
      email,
      noTelepon,
      mataPelajaran,
      mataPelajaranId,
      aktif: nextAktif,
      previousNama: existingGuru.nama,
      previousEmail: existingGuru.email,
    });

    revalidateAdminGuruPaths();

    return {
      success: true,
      message:
        "Data guru berhasil diperbarui dan disinkronkan ke Manajemen User & Mata Pelajaran.",
    };
  } catch (error) {
    console.error("UPDATE GURU ERROR:", error);

    return {
      success: false,
      message: "Gagal memperbarui data guru.",
    };
  }
}

export async function deleteGuru(formData: FormData) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return {
        success: false,
        message: "Akses ditolak. Hanya Admin yang dapat menghapus data guru.",
      };
    }

    await connectDB();

    const id = String(formData.get("id") || "");

    if (!id) {
      return {
        success: false,
        message: "ID guru tidak ditemukan.",
      };
    }

    const deletedGuru = await Guru.findByIdAndDelete(id);

    if (!deletedGuru) {
      return {
        success: false,
        message: "Data guru tidak ditemukan.",
      };
    }

    await removeSyncedUserByGuru(deletedGuru.userId, deletedGuru.email);
    revalidateAdminGuruPaths();

    return {
      success: true,
      message: "Data guru dan akun login terkait berhasil dihapus.",
    };
  } catch (error) {
    console.error("DELETE GURU ERROR:", error);

    return {
      success: false,
      message: "Gagal menghapus data guru.",
    };
  }
}
