export type ImportedQuestionType = "pg" | "esai";

export type ImportedSoalItem = {
  id: string;
  nomorAsli: string;
  pertanyaan: string;
  tipe: ImportedQuestionType;
  opsi: string[];
  jawabanBenar: number;
  kunciRaw: string;
  kunciJawaban: string;
  bobot: number;
  pembahasan: string;
  selected: boolean;
  warnings: string[];
  isDuplicate: boolean;
  duplicateOf: number | null;
  missingKey: boolean;
  needsReview: boolean;
};

export type FailedQuestionBlock = {
  nomor: string;
  cuplikan: string;
  alasan: string;
};

export type ImportParseSummary = {
  totalDitemukan: number;
  totalBerhasil: number;
  totalGagal: number;
  totalTanpaKunci: number;
  totalPerluDiperiksa: number;
  totalDuplikat: number;
};

export type ImportParseResult = {
  soal: ImportedSoalItem[];
  gagalDibaca: FailedQuestionBlock[];
  summary: ImportParseSummary;
};

const EXPLICIT_QUESTION_START_RE =
  /^\s*(?:Q\s*(\d+)\s*(?:>:|>|:|\)|\.-)|(?:Soal|Pertanyaan)\s*(?:No\.?\s*)?(\d+)\s*(?:>:|>|:|\)|\.-)|No\.?\s*(\d+)\s*(?:>:|>|\.|:))\s*(.*)$/i;

const NUMBERED_QUESTION_START_RE = /^\s*(\d+)\s*(?:\.|\))\s+(.+)$/;

const OPTION_LINE_RE =
  /^\s*(?:\(([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])\s*(?:>:|>|\)|\.|:))\s*(.*)$/;

// Separator WAJIB ada agar tidak false-positive menangkap kalimat biasa.
// Contoh cocok: "Kunci Jawaban: B", "Jawaban Benar: C", "K>: E", "Answer = B", "Kunci - D", "Jawaban B"
const KEY_LINE_RE =
  /^\s*(?:K\s*(?:>:|>|:)|(?:Kunci\s*Jawaban|Kunci|Jawaban\s*Benar|Jawaban|Answer|Key)\s*(?:>:|>|:|=|-|\s))\s*(.*)$/i;

// Separator WAJIB untuk mencegah false-positive
const WEIGHT_LINE_RE =
  /^\s*(?:PT\s*(?:>:|>|:)|(?:Bobot\s*Nilai|Bobot|Poin|Points?|Skor|Score)\s*(?:>:|>|:|=|-))\s*(.*)$/i;

// Separator WAJIB. "Penjelasan" tanpa separator tidak dianggap baris pembahasan.
const EXPLANATION_LINE_RE =
  /^\s*(?:(?:PB|Pembahasan\s*Jawaban|Penjelasan|Pembahasan|Keterangan|Explanation)\s*(?:>:|>|:|=|-))\s*(.*)$/i;

// Standalone "T" dihapus karena false-positive (menangkap kata seperti "Teknologi", "Tentukan").
// Separator WAJIB.
const TYPE_LINE_RE =
  /^\s*(?:(?:TIPE|TYPE|Tipe\s*Soal|Jenis\s*Soal|Jenis)\s*(?:>:|>|:|=|-))\s*(.*)$/i;

function normalizeWhitespace(value: string): string {
  return value
    .replace(/\u00A0/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function normalizeForDuplicate(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u00c0-\u024f\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function splitInlineOptions(line: string): string[] {
  // Handle lines where PDF/DOCX extraction joins options like "A. Foo B. Bar C. Baz"
  const trimmed = line.trim();
  if (!OPTION_LINE_RE.test(trimmed)) {
    return [line];
  }

  const parts = trimmed.split(/(?=\s+(?:\([A-E]\)|\[[A-E]\]|[A-E]\s*(?:>:|>|\)|\.))\s+)/);
  if (parts.length <= 1) {
    return [line];
  }

  return parts.map((part) => part.trim()).filter(Boolean);
}

function parseAnswerKey(
  rawKey: string,
  opsi: string[],
  tipe: ImportedQuestionType
): {
  jawabanBenar: number;
  kunciJawaban: string;
  errorWarning: string | null;
} {
  const cleaned = rawKey.trim();

  if (!cleaned) {
    return {
      jawabanBenar: -1,
      kunciJawaban: "",
      errorWarning: null,
    };
  }

  if (tipe === "esai") {
    return {
      jawabanBenar: -1,
      kunciJawaban: cleaned,
      errorWarning: null,
    };
  }

  // Match letter A-E (e.g., "B", "B.", "(B)", "B. Admin, Guru, dan Siswa")
  const letterMatch = cleaned.match(
    /^\s*(?:\(([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])(?:\s*[.)>:,-]|\s*$))/
  );

  if (letterMatch) {
    const letter = (
      letterMatch[1] ||
      letterMatch[2] ||
      letterMatch[3] ||
      ""
    ).toUpperCase();
    const index = letter.charCodeAt(0) - 65;

    if (index >= 0 && index < opsi.length) {
      return {
        jawabanBenar: index,
        kunciJawaban: letter,
        errorWarning: null,
      };
    }

    return {
      jawabanBenar: -1,
      kunciJawaban: letter,
      errorWarning: `Kunci jawaban "${letter}" tidak sesuai dengan jumlah opsi (${opsi.length}).`,
    };
  }

  // Match numeric index 1..5 if formatted numerically
  if (/^\d+$/.test(cleaned)) {
    const numIndex = Number(cleaned) - 1;
    if (numIndex >= 0 && numIndex < opsi.length) {
      return {
        jawabanBenar: numIndex,
        kunciJawaban: String.fromCharCode(65 + numIndex),
        errorWarning: null,
      };
    }
  }

  // Fallback: match exact option text
  const normalizedKey = normalizeForDuplicate(cleaned);
  const matchedIndex = opsi.findIndex(
    (opt) => normalizeForDuplicate(opt) === normalizedKey
  );
  if (matchedIndex >= 0) {
    return {
      jawabanBenar: matchedIndex,
      kunciJawaban: String.fromCharCode(65 + matchedIndex),
      errorWarning: null,
    };
  }

  return {
    jawabanBenar: -1,
    kunciJawaban: cleaned,
    errorWarning: `Kunci jawaban "${cleaned}" tidak dikenali untuk pilihan ganda.`,
  };
}

function parseWeight(rawWeight: string): {
  bobot: number;
  invalidWarning: string | null;
} {
  const cleaned = rawWeight.trim();
  if (!cleaned) {
    return { bobot: 1, invalidWarning: null };
  }

  const match = cleaned.match(/(\d+(?:[.,]\d+)?)/);
  if (!match) {
    return {
      bobot: 1,
      invalidWarning: `Bobot "${cleaned}" tidak valid, disetel ke 1.`,
    };
  }

  const parsed = Number(match[1].replace(",", "."));
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return {
      bobot: 1,
      invalidWarning: `Bobot harus lebih dari 0, disetel ke 1.`,
    };
  }

  return { bobot: parsed, invalidWarning: null };
}

export function revalidateImportedSoalList(
  items: ImportedSoalItem[]
): {
  soal: ImportedSoalItem[];
  duplicateCount: number;
  missingKeyCount: number;
  needsReviewCount: number;
} {
  const seenQuestions = new Map<string, number>();
  let duplicateCount = 0;
  let missingKeyCount = 0;
  let needsReviewCount = 0;

  const updated = items.map((item, idx) => {
    const warnings: string[] = [];
    const normalized = normalizeForDuplicate(item.pertanyaan);

    let isDuplicate = false;
    let duplicateOf: number | null = null;

    if (normalized) {
      const firstIdx = seenQuestions.get(normalized);
      if (firstIdx !== undefined) {
        isDuplicate = true;
        duplicateOf = firstIdx + 1;
        duplicateCount += 1;
        warnings.push(`Terdeteksi duplikat dengan Soal #${duplicateOf}.`);
      } else {
        seenQuestions.set(normalized, idx);
      }
    }

    if (!item.pertanyaan.trim()) {
      warnings.push("Teks pertanyaan masih kosong.");
    }

    let missingKey = false;

    if (item.tipe === "pg") {
      if (item.opsi.length < 2) {
        warnings.push("Pilihan ganda minimal memiliki 2 opsi jawaban.");
      }

      if (item.jawabanBenar < 0 || item.jawabanBenar >= item.opsi.length) {
        missingKey = true;
        missingKeyCount += 1;
        if (item.kunciRaw && item.opsi.length >= 2) {
          const check = parseAnswerKey(item.kunciRaw, item.opsi, "pg");
          warnings.push(
            check.errorWarning || "Belum memiliki kunci jawaban yang valid."
          );
        } else {
          warnings.push("Belum memiliki kunci jawaban.");
        }
      }
    } else if (!item.kunciJawaban.trim()) {
      missingKey = true;
      missingKeyCount += 1;
      warnings.push("Soal esai belum memiliki kunci / pedoman jawaban.");
    }

    if (!Number.isFinite(item.bobot) || item.bobot <= 0) {
      warnings.push("Bobot nilai harus lebih dari 0.");
    }

    const needsReview = warnings.length > 0;
    if (needsReview) {
      needsReviewCount += 1;
    }

    return {
      ...item,
      warnings,
      isDuplicate,
      duplicateOf,
      missingKey,
      needsReview,
    };
  });

  return {
    soal: updated,
    duplicateCount,
    missingKeyCount,
    needsReviewCount,
  };
}

function buildParseResult(
  rawItems: ImportedSoalItem[],
  gagalDibaca: FailedQuestionBlock[]
): ImportParseResult {
  const checked = revalidateImportedSoalList(rawItems);

  return {
    soal: checked.soal,
    gagalDibaca,
    summary: {
      totalDitemukan: checked.soal.length + gagalDibaca.length,
      totalBerhasil: checked.soal.length,
      totalGagal: gagalDibaca.length,
      totalTanpaKunci: checked.missingKeyCount,
      totalPerluDiperiksa: checked.needsReviewCount,
      totalDuplikat: checked.duplicateCount,
    },
  };
}

type RawBlock = {
  nomor: string;
  lines: string[];
};

function splitIntoQuestionBlocks(rawText: string): {
  blocks: RawBlock[];
  hasMarkers: boolean;
} {
  const lines = rawText
    .replace(/\u00A0/g, " ")
    .replace(/\r\n?/g, "\n")
    .split("\n");

  const hasExplicitMarkers = lines.some((line) =>
    EXPLICIT_QUESTION_START_RE.test(line)
  );

  const blocks: RawBlock[] = [];
  let current: RawBlock | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const explicitMatch = line.match(EXPLICIT_QUESTION_START_RE);

    if (explicitMatch) {
      if (current) {
        blocks.push(current);
      }

      const nomor =
        explicitMatch[1] ||
        explicitMatch[2] ||
        explicitMatch[3] ||
        String(blocks.length + 1);
      const firstText = (explicitMatch[4] || "").trim();
      current = {
        nomor,
        lines: firstText ? [firstText] : [],
      };
      continue;
    }

    if (!hasExplicitMarkers) {
      const numberedMatch = line.match(NUMBERED_QUESTION_START_RE);
      if (numberedMatch) {
        if (current) {
          blocks.push(current);
        }
        current = {
          nomor: numberedMatch[1],
          lines: [numberedMatch[2].trim()],
        };
        continue;
      }
    }

    if (current) {
      current.lines.push(line);
    }
  }

  if (current) {
    blocks.push(current);
  }

  return {
    blocks,
    hasMarkers:
      hasExplicitMarkers ||
      lines.some((line) => NUMBERED_QUESTION_START_RE.test(line)),
  };
}

function parseSingleBlock(
  block: RawBlock,
  index: number
): { item?: ImportedSoalItem; failed?: FailedQuestionBlock } {
  const expandedLines = block.lines.flatMap(splitInlineOptions);

  const questionLines: string[] = [];
  const optionsMap = new Map<number, string>();
  let currentSection: "question" | "option" | "explanation" = "question";
  let currentOptionIdx = -1;
  let rawKey = "";
  let rawWeight = "";
  const explanationLines: string[] = [];
  let explicitType: ImportedQuestionType | null = null;

  for (const line of expandedLines) {
    const trimmed = line.trim();

    if (!trimmed) {
      if (currentSection === "question" && questionLines.length > 0) {
        questionLines.push("");
      } else if (
        currentSection === "explanation" &&
        explanationLines.length > 0
      ) {
        explanationLines.push("");
      }
      continue;
    }

    const keyMatch = trimmed.match(KEY_LINE_RE);
    if (keyMatch) {
      rawKey = keyMatch[1].trim();
      currentSection = "question";
      continue;
    }

    const weightMatch = trimmed.match(WEIGHT_LINE_RE);
    if (weightMatch) {
      rawWeight = weightMatch[1].trim();
      currentSection = "question";
      continue;
    }

    const explanationMatch = trimmed.match(EXPLANATION_LINE_RE);
    if (explanationMatch) {
      currentSection = "explanation";
      if (explanationMatch[1].trim()) {
        explanationLines.push(explanationMatch[1].trim());
      }
      continue;
    }

    const typeMatch = trimmed.match(TYPE_LINE_RE);
    if (typeMatch) {
      const val = typeMatch[1].trim().toLowerCase();
      if (
        val.includes("esai") ||
        val.includes("essay") ||
        val.includes("uraian")
      ) {
        explicitType = "esai";
      } else if (
        val.includes("pg") ||
        val.includes("pilihan") ||
        val.includes("multiple")
      ) {
        explicitType = "pg";
      }
      continue;
    }

    const optionMatch = trimmed.match(OPTION_LINE_RE);
    if (optionMatch) {
      const letter = (
        optionMatch[1] ||
        optionMatch[2] ||
        optionMatch[3] ||
        ""
      ).toUpperCase();
      const optionIdx = letter.charCodeAt(0) - 65;
      const optionText = normalizeWhitespace(optionMatch[4] || "");

      if (optionIdx >= 0 && optionIdx <= 4) {
        currentSection = "option";
        currentOptionIdx = optionIdx;
        optionsMap.set(optionIdx, optionText);
        continue;
      }
    }

    if (currentSection === "option" && currentOptionIdx >= 0) {
      const prev = optionsMap.get(currentOptionIdx) || "";
      optionsMap.set(
        currentOptionIdx,
        prev ? `${prev} ${normalizeWhitespace(trimmed)}` : normalizeWhitespace(trimmed)
      );
    } else if (currentSection === "explanation") {
      explanationLines.push(normalizeWhitespace(trimmed));
    } else {
      questionLines.push(normalizeWhitespace(trimmed));
    }
  }

  const pertanyaan = questionLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!pertanyaan) {
    return {
      failed: {
        nomor: block.nomor || String(index + 1),
        cuplikan: block.lines.join(" ").trim().slice(0, 140) || "(Blok kosong)",
        alasan: "Teks pertanyaan tidak ditemukan pada blok soal ini.",
      },
    };
  }

  // Collect ordered options A..E, keeping track of original index for key remapping
  const sortedOptionEntries = [...optionsMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .filter(([, text]) => Boolean(text.trim()));

  const opsi = sortedOptionEntries.map(([, text]) => text.trim());

  const tipe: ImportedQuestionType =
    explicitType || (sortedOptionEntries.length > 0 ? "pg" : "esai");

  // Map rawKey against original letter index first if non-contiguous options were skipped
  let jawabanBenar = -1;
  let kunciJawaban = "";

  if (tipe === "pg") {
    const rawLetterMatch = rawKey
      .trim()
      .match(
        /^\s*(?:\(([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])(?:\s*[.)>:,-]|\s*$))/
      );

    if (rawLetterMatch) {
      const letter = (
        rawLetterMatch[1] ||
        rawLetterMatch[2] ||
        rawLetterMatch[3] ||
        ""
      ).toUpperCase();
      const targetOriginalIdx = letter.charCodeAt(0) - 65;
      const mappedPos = sortedOptionEntries.findIndex(
        ([origIdx]) => origIdx === targetOriginalIdx
      );
      if (mappedPos >= 0) {
        jawabanBenar = mappedPos;
        kunciJawaban = String.fromCharCode(65 + mappedPos);
      }
    } else {
      const parsedKey = parseAnswerKey(rawKey, opsi, "pg");
      jawabanBenar = parsedKey.jawabanBenar;
      kunciJawaban = parsedKey.kunciJawaban;
    }
  } else {
    const parsedKey = parseAnswerKey(rawKey, [], "esai");
    kunciJawaban = parsedKey.kunciJawaban;
  }

  const weightResult = parseWeight(rawWeight);
  const pembahasan = explanationLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return {
    item: {
      id: `import-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
      nomorAsli: block.nomor || String(index + 1),
      pertanyaan,
      tipe,
      opsi: tipe === "pg" ? opsi : [],
      jawabanBenar: tipe === "pg" ? jawabanBenar : -1,
      kunciRaw: rawKey,
      kunciJawaban,
      bobot: weightResult.bobot,
      pembahasan,
      selected: true,
      warnings: [],
      isDuplicate: false,
      duplicateOf: null,
      missingKey: false,
      needsReview: false,
    },
  };
}

export function parseQuestionsFromText(rawText: string): ImportParseResult {
  const cleanedText = rawText.trim();

  if (!cleanedText) {
    return buildParseResult([], [
      {
        nomor: "-",
        cuplikan: "(File kosong)",
        alasan: "Dokumen tidak berisi teks yang dapat dibaca.",
      },
    ]);
  }

  const { blocks } = splitIntoQuestionBlocks(cleanedText);

  if (blocks.length === 0) {
    return buildParseResult([], [
      {
        nomor: "-",
        cuplikan: cleanedText.slice(0, 160),
        alasan:
          "Tidak ditemukan penanda soal seperti Q1:, Q1>, Soal 1:, atau 1. di dalam dokumen.",
      },
    ]);
  }

  const items: ImportedSoalItem[] = [];
  const failed: FailedQuestionBlock[] = [];

  blocks.forEach((block, index) => {
    const parsed = parseSingleBlock(block, index);
    if (parsed.item) {
      items.push(parsed.item);
    } else if (parsed.failed) {
      failed.push(parsed.failed);
    }
  });

  return buildParseResult(items, failed);
}

function getColumnValue(
  row: Record<string, unknown>,
  candidates: string[]
): string {
  const entries = Object.entries(row);

  for (const candidate of candidates) {
    const found = entries.find(
      ([key]) => key.trim().toLowerCase() === candidate.toLowerCase()
    );
    if (found && found[1] !== undefined && found[1] !== null) {
      const val = String(found[1]).trim();
      if (val) return val;
    }
  }

  return "";
}

export function parseQuestionsFromSpreadsheet(
  rows: Record<string, unknown>[]
): ImportParseResult {
  if (!rows.length) {
    return buildParseResult([], [
      {
        nomor: "-",
        cuplikan: "(Sheet kosong)",
        alasan: "File spreadsheet tidak memiliki baris data.",
      },
    ]);
  }

  const firstKeys = Object.keys(rows[0]).map((k) => k.trim().toLowerCase());
  const looksTabular = firstKeys.some((k) =>
    [
      "pertanyaan",
      "soal",
      "question",
      "opsi a",
      "pilihan a",
      "a",
      "kunci",
      "kunci jawaban",
    ].includes(k)
  );

  if (!looksTabular) {
    const joined = rows
      .map((row) =>
        Object.values(row)
          .map((v) => String(v ?? "").trim())
          .filter(Boolean)
          .join(" ")
      )
      .filter(Boolean)
      .join("\n");

    return parseQuestionsFromText(joined);
  }

  const items: ImportedSoalItem[] = [];
  const failed: FailedQuestionBlock[] = [];

  rows.forEach((row, index) => {
    const nomor =
      getColumnValue(row, ["no", "nomor", "no.", "kode"]) ||
      String(index + 1);
    const pertanyaan = getColumnValue(row, [
      "pertanyaan",
      "soal",
      "question",
      "teks soal",
    ]);

    if (!pertanyaan) {
      const preview = Object.values(row)
        .map((v) => String(v ?? "").trim())
        .filter(Boolean)
        .join(" | ");
      if (preview) {
        failed.push({
          nomor,
          cuplikan: preview.slice(0, 140),
          alasan: "Kolom pertanyaan / soal kosong pada baris ini.",
        });
      }
      return;
    }

    const opsi = [
      getColumnValue(row, ["opsi a", "pilihan a", "a", "jawaban a"]),
      getColumnValue(row, ["opsi b", "pilihan b", "b", "jawaban b"]),
      getColumnValue(row, ["opsi c", "pilihan c", "c", "jawaban c"]),
      getColumnValue(row, ["opsi d", "pilihan d", "d", "jawaban d"]),
      getColumnValue(row, ["opsi e", "pilihan e", "e", "jawaban e"]),
    ].filter(Boolean);

    const rawTipe = getColumnValue(row, [
      "tipe",
      "tipe soal",
      "jenis",
      "jenis soal",
    ]).toLowerCase();

    const tipe: ImportedQuestionType =
      rawTipe.includes("esai") || rawTipe.includes("essay")
        ? "esai"
        : opsi.length > 0 || rawTipe.includes("pg")
          ? "pg"
          : "esai";

    const rawKey = getColumnValue(row, [
      "kunci jawaban",
      "kunci",
      "jawaban benar",
      "jawaban",
      "key",
      "answer",
    ]);
    const rawWeight = getColumnValue(row, [
      "bobot",
      "bobot nilai",
      "poin",
      "skor",
      "score",
    ]);
    const pembahasan = getColumnValue(row, [
      "pembahasan",
      "penjelasan",
      "explanation",
      "keterangan",
    ]);

    const parsedKey = parseAnswerKey(rawKey, opsi, tipe);
    const parsedWeight = parseWeight(rawWeight);

    items.push({
      id: `import-xlsx-${Date.now()}-${index}`,
      nomorAsli: nomor,
      pertanyaan,
      tipe,
      opsi: tipe === "pg" ? opsi : [],
      jawabanBenar: tipe === "pg" ? parsedKey.jawabanBenar : -1,
      kunciRaw: rawKey,
      kunciJawaban: parsedKey.kunciJawaban,
      bobot: parsedWeight.bobot,
      pembahasan,
      selected: true,
      warnings: [],
      isDuplicate: false,
      duplicateOf: null,
      missingKey: false,
      needsReview: false,
    });
  });

  return buildParseResult(items, failed);
}
