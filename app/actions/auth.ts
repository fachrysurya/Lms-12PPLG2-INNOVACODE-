"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connectDB } from "../../lib/mongodb";
import {
  getDashboardByRole,
  type Role,
} from "../../lib/auth";
import User from "../../models/User";

type LoginState = {
  error?: string;
};

export async function loginAction(
  _previousState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const identifier = String(formData.get("identifier") || "").trim();
  const password = String(formData.get("password") || "");

  if (!identifier || !password) {
    return {
      error: "Identitas login dan password wajib diisi.",
    };
  }

  let authenticatedUser: {
    id: string;
    nama: string;
    username: string;
    role: Role;
  } | null = null;

  try {
    await connectDB();

    const normalizedIdentifier = identifier.toLowerCase();

    const candidates = await User.find({
      $or: [
        { username: identifier },
        { email: normalizedIdentifier },
        { role: "siswa", nisn: identifier },
        { role: "kepala-sekolah", nip: identifier },
      ],
    }).select("nama username password role aktif");

    if (candidates.length === 0) {
      return {
        error: "Akun tidak ditemukan. Periksa kembali identitas login Anda.",
      };
    }

    const matchingUsers: typeof candidates = [];

    for (const user of candidates) {
      if (await bcrypt.compare(password, user.password)) {
        matchingUsers.push(user);
      }
    }

    if (matchingUsers.length !== 1) {
      return {
        error: "Identitas login atau password salah.",
      };
    }

    const user = matchingUsers[0];

    if (!user.aktif) {
      return {
        error:
          "Akun Anda sedang nonaktif. Silakan hubungi Admin untuk mengaktifkan akun.",
      };
    }

    authenticatedUser = {
      id: user._id.toString(),
      nama: user.nama,
      username: user.username,
      role: user.role,
    };
  } catch (error) {
    console.error("LOGIN ERROR:", error);

    return {
      error: "Login tidak dapat diproses saat ini. Silakan coba lagi.",
    };
  }

  if (!authenticatedUser) {
    return {
      error: "Identitas login atau password salah.",
    };
  }

  const session = {
    id: authenticatedUser.id,
    nama: authenticatedUser.nama,
    username: authenticatedUser.username,
    role: authenticatedUser.role,
  };

  const cookieStore = await cookies();

  cookieStore.set(
    "edu_class_session",
    JSON.stringify(session),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    }
  );

  const requestedRedirect = String(formData.get("redirect") || "");
  const redirectPath =
    requestedRedirect.startsWith("/") &&
    !requestedRedirect.startsWith("//") &&
    !requestedRedirect.includes("\\")
      ? requestedRedirect
      : getDashboardByRole(authenticatedUser.role);

  redirect(redirectPath);
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete("edu_class_session");
  redirect("/login");
}

export type ResetPasswordState = {
  error?: string;
  success?: string;
};

export async function resetPasswordAction(
  _previousState: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const identifier = String(formData.get("identifier") || "").trim();
  const nama = String(formData.get("nama") || "").trim();
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (!identifier || !nama || !newPassword || !confirmPassword) {
    return {
      error: "Semua kolom wajib diisi.",
    };
  }

  if (newPassword.length < 6) {
    return {
      error: "Password baru minimal 6 karakter.",
    };
  }

  if (newPassword !== confirmPassword) {
    return {
      error: "Konfirmasi password tidak cocok.",
    };
  }

  try {
    await connectDB();

    const normalizedIdentifier = identifier.toLowerCase();
    const normalizedNama = nama.replace(/\s+/g, " ").trim().toLowerCase();

    const candidates = await User.find({
      aktif: true,
      $or: [
        { role: "admin", username: identifier },
        { role: "guru", email: normalizedIdentifier },
        { role: "kurikulum", email: normalizedIdentifier },
        { role: "siswa", nisn: identifier },
        { role: "kepala-sekolah", nip: identifier },
        { username: identifier },
        { email: normalizedIdentifier },
      ],
    }).select("_id nama password");

    const matchedUsers = candidates.filter(
      (u) => u.nama.replace(/\s+/g, " ").trim().toLowerCase() === normalizedNama
    );

    if (matchedUsers.length === 0) {
      return {
        error:
          "Akun tidak ditemukan atau nama lengkap tidak sesuai dengan data terdaftar.",
      };
    }

    if (matchedUsers.length > 1) {
      return {
        error:
          "Ditemukan lebih dari satu akun yang cocok. Gunakan NISN, email, NIP, atau username yang lebih spesifik.",
      };
    }

    const targetUser = matchedUsers[0];
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    targetUser.password = hashedPassword;
    await targetUser.save();

    return {
      success:
        "Password berhasil diperbarui. Silakan login menggunakan password baru Anda.",
    };
  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error);
    return {
      error: "Gagal memperbarui password saat ini. Silakan coba lagi.",
    };
  }
}