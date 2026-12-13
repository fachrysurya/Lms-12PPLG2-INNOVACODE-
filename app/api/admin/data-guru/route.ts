import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import Guru from "../../../../models/Guru";
import User from "../../../../models/User";

export async function GET() {
  try {
    await connectDB();

    const [guru, guruUsers] = await Promise.all([
      Guru.find({}).sort({ createdAt: -1 }).lean(),
      User.find({ role: "guru" })
        .select("username email mataPelajaran")
        .lean(),
    ]);

    const userById = new Map(
      guruUsers.map((u) => [u._id.toString(), u])
    );
    const userByEmail = new Map(
      guruUsers
        .filter((u) => Boolean(u.email))
        .map((u) => [String(u.email).toLowerCase(), u])
    );

    return NextResponse.json({
      success: true,
      guru: guru.map((item) => {
        const linkedUser =
          (item.userId ? userById.get(item.userId) : undefined) ||
          userByEmail.get(String(item.email || "").toLowerCase());

        return {
          ...item,
          _id: item._id.toString(),
          userId: item.userId || linkedUser?._id.toString() || "",
          username: linkedUser?.username || "",
        };
      }),
    });
  } catch (error) {
    console.error("GET DATA GURU ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data guru.",
      },
      {
        status: 500,
      }
    );
  }
}
