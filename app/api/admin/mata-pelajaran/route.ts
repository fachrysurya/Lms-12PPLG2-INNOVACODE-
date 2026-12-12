import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import {
  buildKodeMapel,
  findMasterMapel,
  normalizeJurusan,
} from "@/lib/akademik";
import MataPelajaran from "@/models/MataPelajaran";

// GET - mengambil semua mata pelajaran
export async function GET() {
  try {
    await connectDB();

    const rows = await MataPelajaran.find({})
      .sort({ createdAt: -1 })
      .lean();

    const data = rows.map((raw) => {
      const item = raw as unknown as Record<string, unknown>;
      return {
        ...item,
        _id: raw._id.toString(),
        namaMapel: String(item.namaMapel || item.nama_mapel || "").trim(),
        kodeMapel: String(item.kodeMapel || "").trim(),
        kelompok: String(item.kelompok || item.kategori || "Umum").trim(),
        jurusan: normalizeJurusan(String(item.jurusan || "Semua Jurusan")),
        programKelas: String(item.programKelas || "Reguler & Plus").trim(),
        guruPengampu: String(item.guruPengampu || "").trim(),
        aktif:
          typeof item.aktif === "boolean"
            ? item.aktif
            : item.status === "aktif",
      };
    });

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("GET Mata Pelajaran Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data mata pelajaran",
      },
      { status: 500 }
    );
  }
}

// POST - menambah mata pelajaran
export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const namaMapel = String(body.namaMapel || "").trim();
    const kelompok = String(body.kelompok || "").trim();
    const jurusan = normalizeJurusan(
      String(body.jurusan || "Semua Jurusan")
    );
    const programKelas = String(
      body.programKelas || "Reguler & Plus"
    ).trim();
    const guruPengampu = String(body.guruPengampu || "").trim();
    const aktif = body.aktif ?? true;

    if (!namaMapel || !kelompok || !jurusan || !programKelas || !guruPengampu) {
      return NextResponse.json(
        {
          success: false,
          message: "Semua data wajib diisi",
        },
        { status: 400 }
      );
    }

    const masterMapel = findMasterMapel({
      namaMapel,
      jurusan,
      kelompok,
      programKelas,
    });

    if (!masterMapel) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Mata pelajaran harus dipilih dari daftar resmi sesuai jurusan, kelompok, dan program kelas",
        },
        { status: 400 }
      );
    }

    const kodeMapel = buildKodeMapel({
      master: masterMapel,
      jurusan,
      programKelas,
    });

    const existing = await MataPelajaran.findOne({
      $or: [
        { kodeMapel },
        {
          namaMapel: masterMapel.namaMapel,
          jurusan,
          programKelas,
        },
      ],
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Mata pelajaran untuk jurusan dan program kelas tersebut sudah tersedia",
        },
        { status: 400 }
      );
    }

    const data = await MataPelajaran.create({
      namaMapel: masterMapel.namaMapel,
      kodeMapel,
      kelompok: masterMapel.kelompok,
      jurusan,
      programKelas,
      guruPengampu,
      aktif,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Mata pelajaran berhasil ditambahkan",
        data,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Mata Pelajaran Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal menambahkan mata pelajaran",
      },
      { status: 500 }
    );
  }
}

// PUT - mengubah mata pelajaran
export async function PUT(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const id = String(body.id || "");
    const namaMapel = String(body.namaMapel || "").trim();
    const kelompok = String(body.kelompok || "").trim();
    const jurusan = normalizeJurusan(
      String(body.jurusan || "Semua Jurusan")
    );
    const programKelas = String(
      body.programKelas || "Reguler & Plus"
    ).trim();
    const guruPengampu = String(body.guruPengampu || "").trim();
    const aktif = body.aktif ?? true;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "ID mata pelajaran wajib diisi",
        },
        { status: 400 }
      );
    }

    if (!namaMapel || !kelompok || !jurusan || !programKelas || !guruPengampu) {
      return NextResponse.json(
        {
          success: false,
          message: "Semua data wajib diisi",
        },
        { status: 400 }
      );
    }

    const masterMapel = findMasterMapel({
      namaMapel,
      jurusan,
      kelompok,
      programKelas,
    });

    if (!masterMapel) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Mata pelajaran harus dipilih dari daftar resmi sesuai jurusan, kelompok, dan program kelas",
        },
        { status: 400 }
      );
    }

    const kodeMapel = buildKodeMapel({
      master: masterMapel,
      jurusan,
      programKelas,
    });

    const existing = await MataPelajaran.findOne({
      $or: [
        { kodeMapel },
        {
          namaMapel: masterMapel.namaMapel,
          jurusan,
          programKelas,
        },
      ],
      _id: { $ne: id },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Mata pelajaran untuk jurusan dan program kelas tersebut sudah tersedia",
        },
        { status: 400 }
      );
    }

    const data = await MataPelajaran.findByIdAndUpdate(
      id,
      {
        namaMapel: masterMapel.namaMapel,
        kodeMapel,
        kelompok: masterMapel.kelompok,
        jurusan,
        programKelas,
        guruPengampu,
        aktif,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          message: "Mata pelajaran tidak ditemukan",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Mata pelajaran berhasil diperbarui",
      data,
    });
  } catch (error) {
    console.error("PUT Mata Pelajaran Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal memperbarui mata pelajaran",
      },
      { status: 500 }
    );
  }
}

// DELETE - menghapus mata pelajaran
export async function DELETE(request: Request) {
  try {
    await connectDB();

    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "ID mata pelajaran wajib diisi",
        },
        { status: 400 }
      );
    }

    const data = await MataPelajaran.findByIdAndDelete(id);

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          message: "Mata pelajaran tidak ditemukan",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Mata pelajaran berhasil dihapus",
    });
  } catch (error) {
    console.error("DELETE Mata Pelajaran Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal menghapus mata pelajaran",
      },
      { status: 500 }
    );
  }
}
