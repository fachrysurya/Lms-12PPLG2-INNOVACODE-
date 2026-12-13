"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { connectDB } from "../../lib/mongodb";
import User from "../../models/User";
import {
  getDashboardByRole,
  getSession,
  type Role,
  type SessionUser,
} from "../../lib/auth";
import {
  normalizeEmail,
  validateEmailByRole,
} from "../../lib/emailValidation";
import { roleLabel, rolePath } from "./roleLabels";

const SESSION_COOKIE = "edu_class_session";
const MAX_PROFILE_IMAGE_LENGTH = 450_000;
const PROFILE_IMAGE_DATA_URL_RE =
  /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;

export type ProfileData = SessionUser & {
  email: string;
  fotoProfil: string;
  roleLabel: string;
};

function validateProfileImage(raw: string): string | null {
  if (!raw) {
    return null;
  }

  if (!PROFILE_IMAGE_DATA_URL_RE.test(raw)) {
    return "Format foto profil tidak valid. Gunakan gambar JPG, PNG, WebP, atau GIF.";
  }

  if (raw.length > MAX_PROFILE_IMAGE_LENGTH) {
    return "Ukuran foto profil terlalu besar setelah diproses. Gunakan gambar lain.";
  }

  return null;
}

/**
 * Ambil profil user yang sedang login.
 * Data diambil dari MongoDB, dengan cookie session sebagai
 * penentu akun mana yang sedang aktif.
 */
export async function getProfile(): Promise<ProfileData | null> {
  const session = await getSession();

  if (!session) {
    return null;
  }

  const dasar: ProfileData = {
    ...session,
    email: "",
    fotoProfil: "",
    roleLabel: roleLabel[session.role],
  };

  try {
    await connectDB();

    const user = await User.findOne({
      username: session.username,
    })
      .select("nama username email fotoProfil role")
      .lean();

    if (!user) {
      return dasar;
    }

    return {
      id: user._id.toString(),
      nama: user.nama,
      username: user.username,
      role: user.role,
      email: user.email ?? "",
      fotoProfil: user.fotoProfil ?? "",
      roleLabel: roleLabel[user.role],
    };
  } catch (error) {
    console.error("GET PROFILE ERROR:", error);

    return dasar;
  }
}

export type VerifiedLayoutUser = {
  nama: string;
  username: string;
  role: Role;
  fotoProfil: string;
  mataPelajaran?: string;
  redirectTo?: string;
};

/**
 * Verifikasi sesi terhadap data user terbaru di MongoDB:
 * - Jika belum login / akun dihapus / akun nonaktif -> redirectTo: "/login"
 * - Jika role berubah dan tidak sesuai halaman -> redirectTo: dashboard role terbaru
 */
export async function getVerifiedLayoutUser(
  expectedRole: Role
): Promise<VerifiedLayoutUser> {
  const session = await getSession();
  if (!session) {
    return {
      nama: "",
      username: "",
      role: expectedRole,
      fotoProfil: "",
      redirectTo: "/login",
    };
  }

  try {
    await connectDB();

    const user = session.id
      ? await User.findById(session.id)
          .select("nama username role aktif fotoProfil mataPelajaran")
          .lean()
      : await User.findOne({ username: session.username })
          .select("nama username role aktif fotoProfil mataPelajaran")
          .lean();

    if (!user || !user.aktif) {
      return {
        nama: "",
        username: "",
        role: expectedRole,
        fotoProfil: "",
        redirectTo: "/login",
      };
    }

    if (user.role !== expectedRole) {
      return {
        nama: user.nama,
        username: user.username,
        role: user.role,
        fotoProfil: user.fotoProfil ?? "",
        redirectTo: getDashboardByRole(user.role),
      };
    }

    return {
      nama: user.nama,
      username: user.username,
      role: user.role,
      fotoProfil: user.fotoProfil ?? "",
      mataPelajaran: user.mataPelajaran ?? "",
    };
  } catch (error) {
    console.error("VERIFY LAYOUT USER ERROR:", error);

    if (session.role !== expectedRole) {
      return {
        nama: session.nama,
        username: session.username,
        role: session.role,
        fotoProfil: "",
        redirectTo: getDashboardByRole(session.role),
      };
    }

    return {
      nama: session.nama,
      username: session.username,
      role: session.role,
      fotoProfil: "",
    };
  }
}

export async function getCurrentUserFotoProfil(): Promise<string> {
  const session = await getSession();
  if (!session) return "";

  try {
    await connectDB();

    const user = await User.findOne({
      username: session.username,
    })
      .select("fotoProfil")
      .lean();

    return user?.fotoProfil ?? "";
  } catch (error) {
    console.error("GET AVATAR ERROR:", error);
    return "";
  }
}

export async function updateProfile(formData: FormData) {
  const session = await getSession();

  if (!session) {
    return {
      success: false,
      message: "Sesi tidak ditemukan, silakan login ulang.",
    };
  }

  const nama = String(formData.get("nama") || "").trim();
  const email = normalizeEmail(String(formData.get("email") || ""));
  const hasFotoField = formData.has("fotoProfil");
  const fotoProfil = String(formData.get("fotoProfil") || "").trim();

  if (!nama) {
    return {
      success: false,
      message: "Nama wajib diisi.",
    };
  }

  if (email) {
    const emailError = validateEmailByRole(email, session.role);
    if (emailError) {
      return {
        success: false,
        message: emailError,
      };
    }
  }

  if (hasFotoField && fotoProfil) {
    const imageError = validateProfileImage(fotoProfil);
    if (imageError) {
      return {
        success: false,
        message: imageError,
      };
    }
  }

  try {
    await connectDB();

    const updateSet: {
      nama: string;
      email?: string;
      fotoProfil?: string;
    } = {
      nama,
      email: email || undefined,
    };

    const updateUnset: Record<string, 1> = {};

    if (hasFotoField) {
      if (fotoProfil) {
        updateSet.fotoProfil = fotoProfil;
      } else {
        updateUnset.fotoProfil = 1;
      }
    }

    const updated = await User.findOneAndUpdate(
      { username: session.username },
      {
        $set: updateSet,
        ...(Object.keys(updateUnset).length > 0 && { $unset: updateUnset }),
      },
      { new: true }
    );

    const cookieStore = await cookies();

    const sessionBaru = {
      id: session.id,
      nama: updated ? updated.nama : nama,
      username: session.username,
      role: session.role,
    };

    cookieStore.set(
      SESSION_COOKIE,
      JSON.stringify(sessionBaru),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24,
      }
    );

    revalidatePath(`/${rolePath[session.role]}`, "layout");
    revalidatePath(`/${rolePath[session.role]}/profile`);

    return {
      success: true,
      message: updated
        ? "Profil berhasil diperbarui."
        : "Nama profil berhasil diperbarui.",
      nama: sessionBaru.nama,
      email,
      fotoProfil: hasFotoField
        ? updated?.fotoProfil ?? fotoProfil
        : updated?.fotoProfil ?? "",
    };
  } catch (error) {
    console.error("UPDATE PROFILE ERROR:", error);

    return {
      success: false,
      message: "Gagal memperbarui profil.",
    };
  }
}
