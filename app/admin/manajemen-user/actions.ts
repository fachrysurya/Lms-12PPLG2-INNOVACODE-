"use server";

import bcrypt from "bcryptjs";
import { getSession } from "../../../lib/auth";
import {
  normalizeEmail,
  validateEmailByRole,
} from "../../../lib/emailValidation";
import { findMatchingKelas } from "../../../lib/kelasLookup";
import {
  removeSyncedGuruByUser,
  revalidateAdminGuruPaths,
  syncGuruProfileAndMapel,
} from "../../../lib/guruSync";
import { connectDB } from "../../../lib/mongodb";
import User from "../../../models/User";

type UserRole =
  | "admin"
  | "guru"
  | "siswa"
  | "kurikulum"
  | "kepala-sekolah";

const USER_ROLES: UserRole[] = [
  "admin",
  "guru",
  "siswa",
  "kurikulum",
  "kepala-sekolah",
];

function isUserRole(role: string): role is UserRole {
  return USER_ROLES.includes(role as UserRole);
}

function loginIdentifierError(
  role: UserRole,
  email: string,
  nisn: string,
  nip: string
): string | null {
  const emailError = validateEmailByRole(email, role);
  if (emailError) {
    return emailError;
  }

  if (role === "siswa" && !/^\d{10}$/.test(nisn)) {
    return "NISN siswa harus terdiri dari 10 angka.";
  }

  if (role === "kepala-sekolah" && !nip) {
    return "NIP wajib diisi untuk role kepala sekolah.";
  }

  return null;
}

async function findDuplicateEmail(email: string, excludeId?: string) {
  return User.findOne({
    email,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });
}

async function findDuplicateLoginIdentifier(
  role: UserRole,
  email: string,
  nisn: string,
  nip: string,
  excludeId?: string
) {
  const exclude = excludeId ? { _id: { $ne: excludeId } } : {};

  if (role === "siswa") {
    return User.findOne({ role: "siswa", nisn, ...exclude });
  }

  if (role === "kepala-sekolah") {
    return User.findOne({ role: "kepala-sekolah", nip, ...exclude });
  }

  if (role === "guru" || role === "kurikulum") {
    return User.findOne({
      $or: [
        { role: "guru", email },
        { role: "kurikulum", email },
      ],
      ...exclude,
    });
  }

  return null;
}

export async function createUser(formData: FormData) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return {
        success: false,
        message: "Akses ditolak. Hanya Admin yang dapat menambah user.",
      };
    }

    await connectDB();

    const nama = String(formData.get("nama") || "").trim();
    const username = String(formData.get("username") || "").trim();
    const password = String(formData.get("password") || "");
    const nisn = String(formData.get("nisn") || "").trim();
    const nip = String(formData.get("nip") || "").trim();
    const roleValue = String(formData.get("role") || "");
    const jurusan = String(formData.get("jurusan") || "").trim();
    const tingkat = String(formData.get("tingkat") || "").trim();
    const kelasId = String(formData.get("kelasId") || "").trim();
    const noTelepon = String(formData.get("noTelepon") || "").trim();
    const mataPelajaran = String(formData.get("mataPelajaran") || "").trim();
    const mataPelajaranId = String(formData.get("mataPelajaranId") || "").trim();
    const aktif = formData.get("aktif") !== "false";

    if (!nama || !username || !password || !isUserRole(roleValue)) {
      return {
        success: false,
        message: "Nama, username, password, dan role wajib diisi.",
      };
    }

    if (password.length < 6) {
      return {
        success: false,
        message: "Password minimal 6 karakter.",
      };
    }
    const role = roleValue;

    const email = normalizeEmail(String(formData.get("email") || ""));

    const identifierError = loginIdentifierError(role, email, nisn, nip);
    if (identifierError) {
      return { success: false, message: identifierError };
    }

    const kelas =
      role === "siswa"
        ? await findMatchingKelas(kelasId, jurusan, tingkat)
        : null;

    if (role === "siswa" && !kelas) {
      return {
        success: false,
        message: "Pilih kelas yang sesuai dengan jurusan dan tingkat.",
      };
    }

    if (role === "guru" && !mataPelajaran) {
      return {
        success: false,
        message: "Pilih mata pelajaran yang diampu oleh guru.",
      };
    }

    const existingUser = await User.findOne({ username });

    if (existingUser) {
      return {
        success: false,
        message: "Username sudah digunakan.",
      };
    }

    const existingEmail = await findDuplicateEmail(email);

    if (existingEmail) {
      return {
        success: false,
        message: "Email sudah digunakan oleh akun lain.",
      };
    }

    const duplicateIdentifier = await findDuplicateLoginIdentifier(
      role,
      email,
      nisn,
      nip
    );

    if (duplicateIdentifier) {
      return {
        success: false,
        message: "Identitas login sudah digunakan.",
      };
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const createdUser = await User.create({
      nama,
      username,
      password: hashedPassword,
      email,
      nisn: role === "siswa" ? nisn : undefined,
      nip: role === "kepala-sekolah" || (role === "guru" && nip) ? nip : undefined,
      role,
      ...(role === "guru" && { mataPelajaran }),
      ...(kelas && {
        kelas: kelas.namaKelas,
        jurusan: kelas.jurusan,
      }),
      aktif,
    });

    if (role === "guru") {
      await syncGuruProfileAndMapel({
        userId: createdUser._id.toString(),
        nama,
        email,
        nip,
        noTelepon,
        mataPelajaran,
        mataPelajaranId,
        aktif,
      });
    }

    revalidateAdminGuruPaths();

    return {
      success: true,
      message:
        role === "guru"
          ? "Akun guru berhasil ditambahkan dan disinkronkan ke Data Guru & Mata Pelajaran."
          : "User berhasil ditambahkan.",
    };
  } catch (error) {
    console.error("CREATE USER ERROR:", error);

    return {
      success: false,
      message: "Gagal menambahkan user.",
    };
  }
}

export async function updateUser(formData: FormData) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return {
        success: false,
        message: "Akses ditolak. Hanya Admin yang dapat mengubah user.",
      };
    }

    await connectDB();

    const id = String(formData.get("id") || "");
    const nama = String(formData.get("nama") || "").trim();
    const username = String(formData.get("username") || "").trim();
    const password = String(formData.get("password") || "");
    const nisn = String(formData.get("nisn") || "").trim();
    const nip = String(formData.get("nip") || "").trim();
    const roleValue = String(formData.get("role") || "");
    const jurusan = String(formData.get("jurusan") || "").trim();
    const tingkat = String(formData.get("tingkat") || "").trim();
    const kelasId = String(formData.get("kelasId") || "").trim();
    const noTelepon = String(formData.get("noTelepon") || "").trim();
    const mataPelajaran = String(formData.get("mataPelajaran") || "").trim();
    const mataPelajaranId = String(formData.get("mataPelajaranId") || "").trim();
    const hasAktif = formData.has("aktif");
    const aktif = formData.get("aktif") !== "false";

    if (!id || !nama || !username || !isUserRole(roleValue)) {
      return {
        success: false,
        message: "ID, nama, username, dan role wajib diisi.",
      };
    }

    if (password && password.length < 6) {
      return {
        success: false,
        message: "Password baru minimal 6 karakter.",
      };
    }
    const role = roleValue;

    const existingAccount = await User.findById(id).select("nama email role aktif");
    if (!existingAccount) {
      return {
        success: false,
        message: "User tidak ditemukan.",
      };
    }

    const email = formData.has("email")
      ? normalizeEmail(String(formData.get("email") || ""))
      : normalizeEmail(existingAccount.email || "");

    const identifierError = loginIdentifierError(role, email, nisn, nip);
    if (identifierError) {
      return { success: false, message: identifierError };
    }

    const kelas =
      role === "siswa"
        ? await findMatchingKelas(kelasId, jurusan, tingkat)
        : null;

    if (role === "siswa" && !kelas) {
      return {
        success: false,
        message: "Pilih kelas yang sesuai dengan jurusan dan tingkat.",
      };
    }

    if (role === "guru" && !mataPelajaran) {
      return {
        success: false,
        message: "Pilih mata pelajaran yang diampu oleh guru.",
      };
    }

    const duplicateEmail = await findDuplicateEmail(email, id);

    if (duplicateEmail) {
      return {
        success: false,
        message: "Email sudah digunakan oleh akun lain.",
      };
    }

    const duplicateIdentifier = await findDuplicateLoginIdentifier(
      role,
      email,
      nisn,
      nip,
      id
    );

    if (duplicateIdentifier) {
      return {
        success: false,
        message: "Identitas login sudah digunakan.",
      };
    }

    const existingUser = await User.findOne({
      username,
      _id: { $ne: id },
    });

    if (existingUser) {
      return {
        success: false,
        message: "Username sudah digunakan.",
      };
    }

    const updateData: {
      nama: string;
      username: string;
      email: string;
      nisn?: string;
      nip?: string;
      mataPelajaran?: string;
      role: UserRole;
      password?: string;
      aktif?: boolean;
    } = {
      nama,
      username,
      email,
      role,
      ...(role === "siswa" && { nisn }),
      ...((role === "kepala-sekolah" || (role === "guru" && nip)) && { nip }),
      ...(role === "guru" && { mataPelajaran }),
      ...(hasAktif && { aktif }),
    };

    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const unsetData: Record<string, 1> = {};
    if (role !== "siswa") {
      unsetData.nisn = 1;
      unsetData.kelas = 1;
      unsetData.jurusan = 1;
    }
    if (role !== "kepala-sekolah" && !(role === "guru" && nip)) {
      unsetData.nip = 1;
    }
    if (role !== "guru") {
      unsetData.mataPelajaran = 1;
    }

    const updateOperation = {
      $set: {
        ...updateData,
        ...(role === "siswa" && kelas
          ? { kelas: kelas.namaKelas, jurusan: kelas.jurusan }
          : {}),
      },
      ...(Object.keys(unsetData).length > 0 && { $unset: unsetData }),
    };

    const updatedUser = await User.findByIdAndUpdate(
      id,
      updateOperation,
      { new: true }
    );

    if (!updatedUser) {
      return {
        success: false,
        message: "User tidak ditemukan.",
      };
    }

    if (role === "guru") {
      await syncGuruProfileAndMapel({
        userId: updatedUser._id.toString(),
        nama,
        email,
        nip,
        noTelepon,
        mataPelajaran,
        mataPelajaranId,
        aktif: updatedUser.aktif,
        previousNama: existingAccount.nama,
        previousEmail: existingAccount.email,
      });
    } else if (existingAccount.role === "guru") {
      await removeSyncedGuruByUser(
        updatedUser._id.toString(),
        existingAccount.email
      );
    }

    revalidateAdminGuruPaths();

    return {
      success: true,
      message:
        role === "guru"
          ? "Data guru berhasil diperbarui dan disinkronkan ke Data Guru & Mata Pelajaran."
          : "User berhasil diperbarui.",
    };
  } catch (error) {
    console.error("UPDATE USER ERROR:", error);

    return {
      success: false,
      message: "Gagal memperbarui user.",
    };
  }
}

export async function deleteUser(formData: FormData) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return {
        success: false,
        message: "Akses ditolak. Hanya Admin yang dapat menghapus user.",
      };
    }

    await connectDB();

    const id = String(formData.get("id") || "");

    if (!id) {
      return {
        success: false,
        message: "ID user tidak ditemukan.",
      };
    }

    const deletedUser = await User.findByIdAndDelete(id);

    if (!deletedUser) {
      return {
        success: false,
        message: "User tidak ditemukan.",
      };
    }

    if (deletedUser.role === "guru") {
      await removeSyncedGuruByUser(
        deletedUser._id.toString(),
        deletedUser.email
      );
    }

    revalidateAdminGuruPaths();

    return {
      success: true,
      message: "User berhasil dihapus.",
    };
  } catch (error) {
    console.error("DELETE USER ERROR:", error);

    return {
      success: false,
      message: "Gagal menghapus user.",
    };
  }
}