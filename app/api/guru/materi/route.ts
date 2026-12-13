import { NextResponse } from "next/server";
import {
  buildGuruOwnershipFilter,
  getAuthenticatedGuruContext,
} from "../../../../lib/guruAuth";
import { connectDB } from "../../../../lib/mongodb";
import Materi from "../../../../models/Materi";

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

    const materi = await Materi.find(buildGuruOwnershipFilter(guru))
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      guruMapel: guru.mataPelajaran,
      materi: materi.map((item) => ({
        ...item,
        _id: item._id.toString(),
      })),
    });
  } catch (error) {
    console.error("GET MATERI ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data materi.",
      },
      {
        status: 500,
      }
    );
  }
}