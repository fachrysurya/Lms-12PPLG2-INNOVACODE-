import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import {
  inferJurusanFromNamaKelas,
  normalizeJurusan,
} from "../../../../lib/akademik";
import Kelas from "../../../../models/Kelas";
import Siswa from "../../../../models/Siswa";
import User from "../../../../models/User";

type RawKelasDoc = Record<string, unknown> & {
  _id: { toString(): string };
  namaKelas?: string;
  nama_kelas?: string;
  tingkat?: string;
  jurusan?: string;
  programKelas?: string;
  waliKelas?: string;
  aktif?: boolean;
  status?: string;
};

function normalizeKelasDoc(raw: RawKelasDoc) {
  const namaKelas = String(raw.namaKelas || raw.nama_kelas || "").trim();
  const rawJurusan = String(raw.jurusan || "").trim();
  const jurusan = rawJurusan
    ? normalizeJurusan(rawJurusan)
    : inferJurusanFromNamaKelas(namaKelas);
  const programKelas = String(
    raw.programKelas ||
      (namaKelas.toLowerCase().includes("plus") ? "Plus" : "Reguler")
  ).trim();
  const aktif =
    typeof raw.aktif === "boolean" ? raw.aktif : raw.status === "aktif";

  return {
    ...raw,
    _id: raw._id.toString(),
    namaKelas,
    tingkat: String(raw.tingkat || "").trim(),
    jurusan,
    programKelas,
    waliKelas: String(raw.waliKelas || "").trim(),
    aktif,
  };
}

export async function GET(request: Request) {
  try {
    await connectDB();

    const searchParams = new URL(request.url).searchParams;
    const jurusan = normalizeJurusan(searchParams.get("jurusan") || "");
    const tingkat = searchParams.get("tingkat")?.trim();
    const kelasId = searchParams.get("kelasId");

    if (jurusan && tingkat) {
      const semuaKelasTingkat = (await Kelas.find({ tingkat }).lean()) as unknown as RawKelasDoc[];
      const namaKelas = semuaKelasTingkat
        .map(normalizeKelasDoc)
        .filter((item) => item.jurusan === jurusan)
        .map((item) => item.namaKelas)
        .filter(Boolean);

      if (namaKelas.length === 0) {
        return NextResponse.json({ success: true, siswa: [] });
      }

      const [akunSiswa, dataSiswa] = await Promise.all([
        User.find({
          role: "siswa",
          kelas: { $in: namaKelas },
        })
          .select("nama")
          .lean(),
        Siswa.find({ kelas: { $in: namaKelas } })
          .select("nama")
          .lean(),
      ]);

      const siswa = Array.from(
        new Set(
          [...akunSiswa, ...dataSiswa]
            .map((item) => String(item.nama || "").trim())
            .filter(Boolean)
        )
      ).sort((a, b) => a.localeCompare(b, "id"));

      return NextResponse.json({ success: true, siswa });
    }

    if (kelasId) {
      const kelasRaw = (await Kelas.findById(kelasId).lean()) as RawKelasDoc | null;

      if (!kelasRaw) {
        return NextResponse.json(
          {
            success: false,
            message: "Data kelas tidak ditemukan.",
          },
          { status: 404 }
        );
      }

      const kelasDipilih = normalizeKelasDoc(kelasRaw);

      const [akunSiswa, dataSiswa] = await Promise.all([
        User.find({
          role: "siswa",
          kelas: kelasDipilih.namaKelas,
        })
          .select("nama jurusan")
          .lean(),
        Siswa.find({ kelas: kelasDipilih.namaKelas })
          .select("nama")
          .lean(),
      ]);

      const siswa = Array.from(
        new Set(
          [
            ...akunSiswa
              .filter(
                (item) =>
                  !item.jurusan ||
                  !kelasDipilih.jurusan ||
                  normalizeJurusan(item.jurusan) === kelasDipilih.jurusan
              )
              .map((item) => item.nama),
            ...dataSiswa.map((item) => item.nama),
          ]
            .map((nama) => String(nama || "").trim())
            .filter(Boolean)
        )
      ).sort((a, b) => a.localeCompare(b, "id"));

      return NextResponse.json({ success: true, siswa });
    }

    const [kelasRaw, akunSiswa, dataSiswa] = await Promise.all([
      Kelas.find({}).sort({ createdAt: -1 }).lean(),
      User.find({ role: "siswa" }).select("nama kelas jurusan").lean(),
      Siswa.find({}).select("nama kelas").lean(),
    ]);

    const kelas = (kelasRaw as unknown as RawKelasDoc[]).map(normalizeKelasDoc);

    const kelasDenganJumlah = kelas.map((item) => {
      const namaSiswa = new Set(
        [
          ...akunSiswa
            .filter(
              (siswa) =>
                siswa.kelas === item.namaKelas &&
                (!siswa.jurusan ||
                  !item.jurusan ||
                  normalizeJurusan(siswa.jurusan) === item.jurusan)
            )
            .map((siswa) => siswa.nama),
          ...dataSiswa
            .filter((siswa) => siswa.kelas === item.namaKelas)
            .map((siswa) => siswa.nama),
        ]
          .map((nama) => String(nama || "").trim())
          .filter(Boolean)
      );

      return {
        ...item,
        jumlahSiswa: namaSiswa.size,
      };
    });

    return NextResponse.json({
      success: true,
      kelas: kelasDenganJumlah,
    });
  } catch (error) {
    console.error("GET KELAS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data kelas.",
      },
      {
        status: 500,
      }
    );
  }
}