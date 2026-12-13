import { NextResponse } from "next/server";
import {
  buildGuruOwnershipFilter,
  getAuthenticatedGuruContext,
} from "../../../../lib/guruAuth";
import { connectDB } from "../../../../lib/mongodb";
import Tugas from "../../../../models/Tugas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const guru = await getAuthenticatedGuruContext();

    if (!guru) {
      return NextResponse.json(
        {
          success: false,
          message: "Akses ditolak. Halaman ini hanya untuk guru.",
        },
        { status: 403 }
      );
    }

    await connectDB();

    const tugas = await Tugas.find(buildGuruOwnershipFilter(guru))
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      guruMapel: guru.mataPelajaran,
      tugas: tugas.map((item) => ({
        ...item,
        _id: item._id.toString(),
      })),
    });
  } catch (error) {
    console.error("GET TUGAS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data tugas.",
      },
      {
        status: 500,
      }
    );
  }
}