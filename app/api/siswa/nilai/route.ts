import { NextResponse } from "next/server";
import { getSession } from "../../../../lib/auth";
import { getSiswaIdentity } from "../../../actions/siswaIdentity";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();

    if (!session || session.role !== "siswa") {
      return NextResponse.json(
        {
          success: false,
          message: "Akses ditolak. Halaman ini hanya untuk siswa.",
        },
        { status: 403 }
      );
    }

    const identitas = await getSiswaIdentity();

    if (!identitas) {
      return NextResponse.json(
        {
          success: false,
          message: "Identitas siswa tidak ditemukan.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      hiddenForStudents: true,
      message:
        "Nilai tugas dan asesmen hanya dapat dilihat oleh guru dan tidak ditampilkan pada halaman siswa.",
      nilai: [],
    });
  } catch (error) {
    console.error("GET NILAI SISWA ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data nilai.",
      },
      { status: 500 }
    );
  }
}
