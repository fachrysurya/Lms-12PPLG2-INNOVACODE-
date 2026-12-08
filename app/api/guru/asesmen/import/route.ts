import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { extractText, extractTextItems } from "unpdf";
import * as XLSX from "xlsx";
import { getSession } from "../../../../../lib/auth";
import {
  parseQuestionsFromDocxHtml,
  parseQuestionsFromSpreadsheet,
  parseQuestionsFromText,
} from "../../../../../lib/questionParser";

export const dynamic = "force-dynamic";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const SUPPORTED_EXTENSIONS = new Set(["docx", "pdf", "txt", "xlsx", "xls", "csv"]);

function getFileExtension(filename: string): string {
  const parts = filename.toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

async function extractPdfLines(buffer: Buffer): Promise<string> {
  const data = new Uint8Array(buffer);

  try {
    const { items } = await extractTextItems(data);

    if (Array.isArray(items) && items.length > 0) {
      const pageTexts = items.map((pageItems) => {
        const lines: string[] = [];
        let currentLine = "";
        let lastY: number | null = null;

        for (const item of pageItems) {
          const text = item.str || "";
          if (!text && !item.hasEOL) continue;

          if (lastY !== null && Math.abs(item.y - lastY) > 3) {
            if (currentLine.trim()) {
              lines.push(currentLine.trim());
            }
            currentLine = text;
          } else {
            currentLine =
              currentLine && text && !currentLine.endsWith(" ") && !text.startsWith(" ")
                ? `${currentLine} ${text}`
                : `${currentLine}${text}`;
          }

          lastY = item.y;

          if (item.hasEOL) {
            if (currentLine.trim()) {
              lines.push(currentLine.trim());
            }
            currentLine = "";
            lastY = null;
          }
        }

        if (currentLine.trim()) {
          lines.push(currentLine.trim());
        }

        return lines.join("\n");
      });

      const combined = pageTexts.filter(Boolean).join("\n");
      if (combined.trim()) {
        return combined;
      }
    }
  } catch (structuredErr) {
    console.warn("PDF structured extraction fallback:", structuredErr);
  }

  const fallback = await extractText(data, { mergePages: true });
  return fallback.text || "";
}

export async function POST(request: Request) {
  try {
    const session = await getSession();

    if (!session || session.role !== "guru") {
      return NextResponse.json(
        {
          success: false,
          message: "Akses ditolak. Fitur ini hanya untuk guru.",
        },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message: "Pilih file soal terlebih dahulu.",
        },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "File yang diunggah kosong.",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          message: "Ukuran file maksimal 10 MB.",
        },
        { status: 400 }
      );
    }

    const ext = getFileExtension(file.name);
    if (!SUPPORTED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Format file tidak didukung. Gunakan file DOCX, PDF, TXT, atau XLSX.",
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (ext === "xlsx" || ext === "xls" || ext === "csv") {
      const workbook = XLSX.read(buffer, { type: "buffer" });
      const firstSheetName = workbook.SheetNames[0];

      if (!firstSheetName) {
        return NextResponse.json(
          {
            success: false,
            message: "File spreadsheet tidak memiliki sheet.",
          },
          { status: 400 }
        );
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: "",
      });

      const parsed = parseQuestionsFromSpreadsheet(rows);

      return NextResponse.json({
        success: true,
        fileName: file.name,
        format: ext.toUpperCase(),
        ...parsed,
      });
    }

    let parsed;

    if (ext === "docx") {
      const [htmlResult, rawResult] = await Promise.all([
        mammoth.convertToHtml({ buffer }),
        mammoth.extractRawText({ buffer }),
      ]);
      parsed = parseQuestionsFromDocxHtml(
        htmlResult.value || "",
        rawResult.value || ""
      );
    } else {
      let rawText = "";
      if (ext === "txt") {
        rawText = buffer.toString("utf-8");
      } else if (ext === "pdf") {
        rawText = await extractPdfLines(buffer);
      }
      parsed = parseQuestionsFromText(rawText);
    }

    return NextResponse.json({
      success: true,
      fileName: file.name,
      format: ext.toUpperCase(),
      ...parsed,
    });
  } catch (error) {
    console.error("IMPORT SOAL ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Gagal membaca isi dokumen. Pastikan file tidak rusak atau terenkripsi.",
      },
      { status: 500 }
    );
  }
}
