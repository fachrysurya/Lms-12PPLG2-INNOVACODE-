import { NextResponse } from "next/server";
import { getSession } from "../../../../lib/auth";
import { connectDB } from "../../../../lib/mongodb";
import Asesmen from "../../../../models/Asesmen";
import HasilAsesmen from "../../../../models/HasilAsesmen";
import PengumpulanTugas from "../../../../models/Pengumpulan";
import Tugas from "../../../../models/Tugas";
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

    await connectDB();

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

    const [pengumpulan, hasilAsesmen] = await Promise.all([
      PengumpulanTugas.find({
        siswaId: identitas.siswaId,
        dinilai: true,
      })
        .sort({ updatedAt: -1, createdAt: -1 })
        .select("tugasId mataPelajaran nilai umpanBalik updatedAt createdAt")
        .lean(),
      HasilAsesmen.find({
        siswaId: identitas.siswaId,
        dinilai: true,
      })
        .sort({ updatedAt: -1, createdAt: -1 })
        .select("asesmenId mataPelajaran skor umpanBalik updatedAt createdAt")
        .lean(),
    ]);

    const tugasIds = [...new Set(pengumpulan.map((item) => item.tugasId))];
    const asesmenIds = [...new Set(hasilAsesmen.map((item) => item.asesmenId))];

    const [tugas, asesmen] = await Promise.all([
      tugasIds.length
        ? Tugas.find({ _id: { $in: tugasIds } })
            .select("judul mataPelajaran")
            .lean()
        : Promise.resolve([]),
      asesmenIds.length
        ? Asesmen.find({ _id: { $in: asesmenIds } })
            .select("judul mataPelajaran jenis")
            .lean()
        : Promise.resolve([]),
    ]);

    const tugasPerId = new Map(
      tugas.map((item) => [item._id.toString(), item])
    );
    const asesmenPerId = new Map(
      asesmen.map((item) => [item._id.toString(), item])
    );

    const daftarNilai = [
      ...pengumpulan.map((item) => {
        const tugasInfo = tugasPerId.get(item.tugasId);
        return {
          id: `tugas-${item._id.toString()}`,
          kategori: "Tugas" as const,
          tugasId: item.tugasId,
          judulTugas: tugasInfo?.judul || "Tugas tidak tersedia",
          mataPelajaran: item.mataPelajaran || tugasInfo?.mataPelajaran || "-",
          nilai: item.nilai,
          umpanBalik: item.umpanBalik || "",
          dinilaiPada: item.updatedAt || item.createdAt,
        };
      }),
      ...hasilAsesmen.map((item) => {
        const asesmenInfo = asesmenPerId.get(item.asesmenId);
        return {
          id: `asesmen-${item._id.toString()}`,
          kategori: "Asesmen" as const,
          tugasId: item.asesmenId,
          judulTugas: asesmenInfo?.judul || "Asesmen tidak tersedia",
          mataPelajaran:
            item.mataPelajaran || asesmenInfo?.mataPelajaran || "-",
          nilai: item.skor,
          umpanBalik: item.umpanBalik || "",
          dinilaiPada: item.updatedAt || item.createdAt,
        };
      }),
    ].sort((a, b) => {
      const timeA = a.dinilaiPada ? new Date(a.dinilaiPada).getTime() : 0;
      const timeB = b.dinilaiPada ? new Date(b.dinilaiPada).getTime() : 0;
      return timeB - timeA;
    });

    return NextResponse.json({
      success: true,
      nilai: daftarNilai,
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
