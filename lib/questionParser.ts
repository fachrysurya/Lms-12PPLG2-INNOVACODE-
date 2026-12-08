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

const DOCX_MARK_TOKEN = "[[DOCX_MARK]]";

const EXPLICIT_QUESTION_START_RE =
  /^\s*(?:Q\s*(\d+)\s*(?:>:|>|:|\)|\.-)|(?:Soal|Pertanyaan)\s*(?:No\.?\s*)?(\d+)\s*(?:>:|>|:|\)|\.-)|No\.?\s*(\d+)\s*(?:>:|>|\.|:))\s*(.*)$/i;

const NUMBERED_QUESTION_START_RE = /^\s*(\d+)\s*(?:\.|\))\s+(.+)$/;

const OPTION_LINE_RE =
  /^\s*(?:([*✓✔✅]|\[[xX✓✔]\])\s*)?(?:\(([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])\s*(?:\*\s*)?(?:>:|>|\)|\.|:)\s*(\*)?)\s*(.*)$/;

// Separator WAJIB ada agar tidak false-positive menangkap kalimat biasa.
const KEY_LINE_RE =
  /^\s*(?:(?:K|KJ|ANS)\s*(?:>:|>|:|=|-)|(?:Kunci\s*(?:Jawaban|Soal|Pilihan)?|Jawaban\s*(?:yang\s*)?(?:Benar|Tepat)|Jawabannya|Jawaban|Jawab|Answer|Correct\s*Answer|Correct|Key|Opsi\s*Benar|Pilihan\s*Benar)\s*(?:>:|>|:|=|-|\s))\s*(.*)$/i;

const WEIGHT_LINE_RE =
  /^\s*(?:PT\s*(?:>:|>|:)|(?:Bobot\s*Nilai|Bobot|Poin|Points?|Skor|Score)\s*(?:>:|>|:|=|-))\s*(.*)$/i;

const EXPLANATION_LINE_RE =
  /^\s*(?:(?:PB|Pembahasan\s*Jawaban|Penjelasan|Pembahasan|Keterangan|Explanation)\s*(?:>:|>|:|=|-))\s*(.*)$/i;

const TYPE_LINE_RE =
  /^\s*(?:(?:TIPE|TYPE|Tipe\s*Soal|Jenis\s*Soal|Jenis)\s*(?:>:|>|:|=|-))\s*(.*)$/i;

const ANSWER_SECTION_HEADER_RE =
  /^\s*(?:KUNCI\s*JAWABAN(?:\s*(?:PILIHAN\s*GANDA|PG|ESAI|SOAL|UJIAN|ASESMEN))?|KUNCI\s*SOAL|DAFTAR\s*KUNCI(?:\s*JAWABAN)?|ANSWER\s*KEY)\s*:?\s*$/i;

const INLINE_ANSWER_SECTION_RE =
  /^\s*(?:KUNCI\s*JAWABAN(?:\s*(?:PILIHAN\s*GANDA|PG|ESAI|SOAL|UJIAN|ASESMEN))?|KUNCI\s*SOAL|DAFTAR\s*KUNCI|ANSWER\s*KEY)\s*[:=-]\s*(.+)$/i;

const NUMBERED_KEY_PAIR_RE =
  /(?:^|[\s,;|]+)(?:Q|No\.?|Soal)?\s*(\d+)\s*[.):=\-]\s*(?:\(([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])(?:\b|\s*\.))(?=$|[\s,;|])/gi;

const SHORT_NUMBERED_KEY_LINE_RE =
  /^\s*(?:Q|No\.?|Soal)?\s*(\d+)\s*[.):=\-]\s*(?:\(([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e]))\s*\.?\s*$/i;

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

function stripOptionMarkers(raw: string): {
  text: string;
  explicitMark: boolean;
  docxMark: boolean;
} {
  let text = raw;
  let docxMark = false;
  let explicitMark = false;

  if (text.includes(DOCX_MARK_TOKEN)) {
    docxMark = true;
    text = text.split(DOCX_MARK_TOKEN).join(" ");
  }

  // Trailing explicit markers like "(Benar)", "[Kunci]", "✓", "✔", "✅", " *"
  const trailingRe =
    /\s*(?:\((?:benar|kunci(?:\s*jawaban)?|jawaban\s*benar)\)|\[(?:benar|kunci(?:\s*jawaban)?|x|✓|✔)\]|[✓✔✅]|<<benar>>)\s*$/i;
  if (trailingRe.test(text)) {
    explicitMark = true;
    text = text.replace(trailingRe, "");
  }

  if (/\s+\*\s*$/.test(text)) {
    explicitMark = true;
    text = text.replace(/\s+\*\s*$/, "");
  }

  return {
    text: normalizeWhitespace(text),
    explicitMark,
    docxMark,
  };
}

function splitInlineMetadata(line: string): string[] {
  const withoutPipes = line.replace(/\s*\|\s*(?=(?:K\s*>?:|KJ\s*:|Kunci|Jawaban|Bobot|PT\s*>?:|Pembahasan))/gi, "\n");
  const splitMarkers = withoutPipes.replace(
    /\s+(?=(?:K\s*>?:|PT\s*>?:|Kunci\s*Jawaban\s*[:=-]|Kunci\s*[:=-]|KJ\s*[:=-]|Jawaban\s*Benar\s*[:=-]|Bobot(?:\s*Nilai)?\s*[:=-]|Pembahasan\s*[:=-]))/gi,
    "\n"
  );
  return splitMarkers
    .split("\n")
    .map((part) => part.trim())
    .filter(Boolean);
}

function splitInlineOptions(line: string): string[] {
  const metaSplit = splitInlineMetadata(line);
  const results: string[] = [];

  for (const segment of metaSplit) {
    const trimmed = segment.trim();
    if (!OPTION_LINE_RE.test(trimmed)) {
      results.push(segment);
      continue;
    }

    const parts = trimmed.split(
      /(?=\s+(?:[*✓✔✅]\s*)?(?:\([A-Ea-e]\)|\[[A-Ea-e]\]|[A-Ea-e]\s*(?:\*\s*)?(?:>:|>|\)|\.))\s+)/
    );
    if (parts.length <= 1) {
      results.push(segment);
    } else {
      for (const part of parts) {
        const cleanPart = part.trim();
        if (cleanPart) results.push(cleanPart);
      }
    }
  }

  return results;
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
  const cleaned = rawKey
    .trim()
    .replace(/^(?:adalah|yaitu|=|:)\s*/i, "")
    .trim();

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

  // Match phrases like "Pilihan B", "Opsi C", "Jawaban D", "Huruf A", "Option B"
  const prefixedLetterMatch = cleaned.match(
    /^(?:pilihan|opsi|jawaban|huruf|option|choice)\s*\(?([A-Ea-e])\)?(?:\s*[.)>:,-]|\s*$)/i
  );
  if (prefixedLetterMatch) {
    const letter = prefixedLetterMatch[1].toUpperCase();
    const index = letter.charCodeAt(0) - 65;
    if (index >= 0 && index < opsi.length) {
      return {
        jawabanBenar: index,
        kunciJawaban: letter,
        errorWarning: null,
      };
    }
  }

  // Match letter A-E (e.g., "B", "B.", "(B)", "[B]", "B. Admin, Guru, dan Siswa")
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

function extractPairsFromLine(
  line: string,
  keyMap: Map<string, string>
): number {
  let matched = 0;
  NUMBERED_KEY_PAIR_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = NUMBERED_KEY_PAIR_RE.exec(line)) !== null) {
    const num = match[1];
    const letter = (match[2] || match[3] || match[4] || "").toUpperCase();
    if (num && letter) {
      keyMap.set(num, letter);
      matched += 1;
    }
  }
  return matched;
}

function extractTrailingAnswerKeySection(lines: string[]): {
  questionLines: string[];
  keyMap: Map<string, string>;
} {
  const keyMap = new Map<string, string>();
  const cleanedLines = lines.map((line) => line.trimEnd());

  // 1. Check for explicit Answer Key section header anywhere in the second half / bottom
  let headerIdx = -1;
  for (let i = 0; i < cleanedLines.length; i++) {
    const trimmed = cleanedLines[i].trim();
    if (ANSWER_SECTION_HEADER_RE.test(trimmed)) {
      headerIdx = i;
      break;
    }
    const inlineMatch = trimmed.match(INLINE_ANSWER_SECTION_RE);
    if (inlineMatch) {
      const pairs = new Map<string, string>();
      if (extractPairsFromLine(inlineMatch[1], pairs) >= 2) {
        headerIdx = i;
        break;
      }
    }
  }

  if (headerIdx >= 0) {
    for (let i = headerIdx; i < cleanedLines.length; i++) {
      const trimmed = cleanedLines[i].trim();
      if (!trimmed) continue;

      const inlineMatch = trimmed.match(INLINE_ANSWER_SECTION_RE);
      if (inlineMatch) {
        extractPairsFromLine(inlineMatch[1], keyMap);
        continue;
      }

      if (ANSWER_SECTION_HEADER_RE.test(trimmed)) {
        continue;
      }

      const pairCount = extractPairsFromLine(trimmed, keyMap);
      if (pairCount === 0) {
        // Essay key line like "6. Jelaskan ..."
        const essayMatch = trimmed.match(
          /^\s*(?:Q|No\.?|Soal)?\s*(\d+)\s*[.):=\-]\s+(.+)$/i
        );
        if (essayMatch) {
          keyMap.set(essayMatch[1], essayMatch[2].trim());
        }
      }
    }

    if (keyMap.size > 0) {
      return {
        questionLines: cleanedLines.slice(0, headerIdx),
        keyMap,
      };
    }
  }

  // 2. Fallback: unheaded trailing short key lines at the very end (e.g., "1. B", "2. C" ...)
  let tailStart = cleanedLines.length;
  let tailKeyCount = 0;
  for (let i = cleanedLines.length - 1; i >= 0; i--) {
    const trimmed = cleanedLines[i].trim();
    if (!trimmed) continue;
    if (SHORT_NUMBERED_KEY_LINE_RE.test(trimmed)) {
      tailStart = i;
      tailKeyCount += 1;
    } else {
      break;
    }
  }

  if (tailKeyCount >= 2 && tailStart > 0) {
    for (let i = tailStart; i < cleanedLines.length; i++) {
      extractPairsFromLine(cleanedLines[i].trim(), keyMap);
    }
    return {
      questionLines: cleanedLines.slice(0, tailStart),
      keyMap,
    };
  }

  return {
    questionLines: cleanedLines,
    keyMap,
  };
}

type RawBlock = {
  nomor: string;
  lines: string[];
};

function splitIntoQuestionBlocks(lines: string[]): {
  blocks: RawBlock[];
  hasMarkers: boolean;
} {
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
  index: number,
  externalKeyMap: Map<string, string>
): { item?: ImportedSoalItem; failed?: FailedQuestionBlock } {
  const expandedLines = block.lines.flatMap(splitInlineOptions);

  const questionLines: string[] = [];
  const optionsMap = new Map<
    number,
    { text: string; explicitMark: boolean; docxMark: boolean }
  >();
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

    const cleanLine = trimmed.split(DOCX_MARK_TOKEN).join(" ").trim();

    const keyMatch = cleanLine.match(KEY_LINE_RE);
    if (keyMatch) {
      rawKey = keyMatch[1].trim();
      currentSection = "question";
      continue;
    }

    const weightMatch = cleanLine.match(WEIGHT_LINE_RE);
    if (weightMatch) {
      rawWeight = weightMatch[1].trim();
      currentSection = "question";
      continue;
    }

    const explanationMatch = cleanLine.match(EXPLANATION_LINE_RE);
    if (explanationMatch) {
      currentSection = "explanation";
      if (explanationMatch[1].trim()) {
        explanationLines.push(explanationMatch[1].trim());
      }
      continue;
    }

    const typeMatch = cleanLine.match(TYPE_LINE_RE);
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
      const leadingMark = Boolean(optionMatch[1]);
      const letter = (
        optionMatch[2] ||
        optionMatch[3] ||
        optionMatch[4] ||
        ""
      ).toUpperCase();
      const letterStarMark = Boolean(optionMatch[5]) || /\*/.test(optionMatch[0].slice(0, 6));
      const optionIdx = letter.charCodeAt(0) - 65;
      const cleanedOpt = stripOptionMarkers(optionMatch[6] || "");

      if (optionIdx >= 0 && optionIdx <= 4) {
        currentSection = "option";
        currentOptionIdx = optionIdx;
        optionsMap.set(optionIdx, {
          text: cleanedOpt.text,
          explicitMark: leadingMark || letterStarMark || cleanedOpt.explicitMark,
          docxMark: cleanedOpt.docxMark,
        });
        continue;
      }
    }

    if (currentSection === "option" && currentOptionIdx >= 0) {
      const prev = optionsMap.get(currentOptionIdx);
      const cleanedCont = stripOptionMarkers(trimmed);
      if (prev && cleanedCont.text) {
        optionsMap.set(currentOptionIdx, {
          text: prev.text
            ? `${prev.text} ${cleanedCont.text}`
            : cleanedCont.text,
          explicitMark: prev.explicitMark || cleanedCont.explicitMark,
          docxMark: prev.docxMark || cleanedCont.docxMark,
        });
      }
    } else if (currentSection === "explanation") {
      explanationLines.push(normalizeWhitespace(cleanLine));
    } else {
      questionLines.push(normalizeWhitespace(cleanLine));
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
        cuplikan:
          block.lines
            .join(" ")
            .split(DOCX_MARK_TOKEN)
            .join(" ")
            .trim()
            .slice(0, 140) || "(Blok kosong)",
        alasan: "Teks pertanyaan tidak ditemukan pada blok soal ini.",
      },
    };
  }

  const sortedOptionEntries = [...optionsMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .filter(([, entry]) => Boolean(entry.text.trim()));

  const opsi = sortedOptionEntries.map(([, entry]) => entry.text.trim());

  const tipe: ImportedQuestionType =
    explicitType || (sortedOptionEntries.length > 0 ? "pg" : "esai");

  const nomorAsli = block.nomor || String(index + 1);
  if (!rawKey) {
    const extKey =
      externalKeyMap.get(nomorAsli) ||
      externalKeyMap.get(String(index + 1)) ||
      "";
    if (extKey) {
      rawKey = extKey;
    }
  }

  let jawabanBenar = -1;
  let kunciJawaban = "";

  if (tipe === "pg") {
    const rawLetterMatch = rawKey
      .trim()
      .match(
        /^\s*(?:(?:pilihan|opsi|jawaban|huruf|option|choice)\s+)?(?:\(([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])(?:\s*[.)>:,-]|\s*$))/i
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
    } else if (rawKey.trim()) {
      const parsedKey = parseAnswerKey(rawKey, opsi, "pg");
      jawabanBenar = parsedKey.jawabanBenar;
      kunciJawaban = parsedKey.kunciJawaban;
    }

    // Check explicit text marks (*, ✓, (Benar), (Kunci)) on options
    if (jawabanBenar < 0 && sortedOptionEntries.length > 0) {
      const markedPos = sortedOptionEntries.findIndex(
        ([, entry]) => entry.explicitMark
      );
      if (markedPos >= 0) {
        jawabanBenar = markedPos;
        kunciJawaban = String.fromCharCode(65 + markedPos);
        rawKey = rawKey || kunciJawaban;
      }
    }

    // Check unique DOCX formatting mark (bold/underline/highlight on a subset of options)
    if (jawabanBenar < 0 && sortedOptionEntries.length >= 2) {
      const docxMarkedPositions = sortedOptionEntries
        .map(([, entry], pos) => (entry.docxMark ? pos : -1))
        .filter((pos) => pos >= 0);

      if (
        docxMarkedPositions.length > 0 &&
        docxMarkedPositions.length < sortedOptionEntries.length
      ) {
        jawabanBenar = docxMarkedPositions[0];
        kunciJawaban = String.fromCharCode(65 + jawabanBenar);
        rawKey = rawKey || kunciJawaban;
      }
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
      nomorAsli,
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

  const rawLines = cleanedText
    .replace(/\u00A0/g, " ")
    .replace(/\r\n?/g, "\n")
    .split("\n");

  const { questionLines, keyMap } = extractTrailingAnswerKeySection(rawLines);
  const { blocks } = splitIntoQuestionBlocks(questionLines);

  if (blocks.length === 0) {
    return buildParseResult([], [
      {
        nomor: "-",
        cuplikan: cleanedText.split(DOCX_MARK_TOKEN).join(" ").slice(0, 160),
        alasan:
          "Tidak ditemukan penanda soal seperti Q1:, Q1>, Soal 1:, atau 1. di dalam dokumen.",
      },
    ]);
  }

  const items: ImportedSoalItem[] = [];
  const failed: FailedQuestionBlock[] = [];

  blocks.forEach((block, index) => {
    const parsed = parseSingleBlock(block, index, keyMap);
    if (parsed.item) {
      items.push(parsed.item);
    } else if (parsed.failed) {
      failed.push(parsed.failed);
    }
  });

  return buildParseResult(items, failed);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    });
}

function stripHtmlTags(input: string): string {
  return decodeHtmlEntities(
    input
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
  );
}

function isFormattedOptionFragment(fragmentHtml: string, plainText: string): boolean {
  const cleanPlain = normalizeWhitespace(plainText);
  if (!cleanPlain) return false;

  const formattedSegments: string[] = [];
  const tagRe =
    /<(strong|b|u|mark)\b[^>]*>([\s\S]*?)<\/\1>|<span\b[^>]*style=["'][^"']*(?:font-weight\s*:\s*(?:bold|[6-9]00)|background(?:-color)?\s*:|text-decoration\s*:\s*underline)[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi;

  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(fragmentHtml)) !== null) {
    const inner = normalizeWhitespace(stripHtmlTags(match[2] || match[3] || ""));
    if (inner) formattedSegments.push(inner);
  }

  if (formattedSegments.length === 0) return false;

  const formattedLen = formattedSegments.join(" ").length;
  if (formattedLen >= Math.max(1, cleanPlain.length * 0.65)) {
    return true;
  }

  // Also detect bold option letter like "<strong>B.</strong> Jawaban"
  return formattedSegments.some((seg) =>
    /^(?:\(?[A-Ea-e]\)?\.?|\[[A-Ea-e]\][.):]?|[A-Ea-e][.):])$/.test(seg)
  );
}

function tryParseDocxTables(html: string): {
  tabularRows: Record<string, unknown>[];
  remainingHtml: string;
} {
  const tabularRows: Record<string, unknown>[] = [];
  const headerKeywords = new Set([
    "pertanyaan",
    "soal",
    "question",
    "teks soal",
    "opsi a",
    "pilihan a",
    "a",
    "kunci",
    "kunci jawaban",
    "jawaban benar",
  ]);

  const remainingHtml = html.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (fullTable, tableInner) => {
    const rows: string[][] = [];
    const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let trMatch: RegExpExecArray | null;
    while ((trMatch = trRe.exec(tableInner)) !== null) {
      const cells: string[] = [];
      const cellRe = /<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi;
      let cellMatch: RegExpExecArray | null;
      while ((cellMatch = cellRe.exec(trMatch[1])) !== null) {
        const rawCellHtml = cellMatch[1];
        const plain = normalizeWhitespace(stripHtmlTags(rawCellHtml));
        const marked =
          OPTION_LINE_RE.test(plain) && isFormattedOptionFragment(rawCellHtml, plain)
            ? `${plain} ${DOCX_MARK_TOKEN}`
            : plain;
        cells.push(marked);
      }
      if (cells.some(Boolean)) {
        rows.push(cells);
      }
    }

    if (rows.length >= 2) {
      const headers = rows[0].map((h) => h.split(DOCX_MARK_TOKEN).join("").trim());
      const looksTabular = headers.some((h) => headerKeywords.has(h.toLowerCase()));

      if (looksTabular) {
        for (let r = 1; r < rows.length; r++) {
          const rowObj: Record<string, unknown> = {};
          headers.forEach((header, idx) => {
            if (header) {
              rowObj[header] = (rows[r][idx] || "").split(DOCX_MARK_TOKEN).join("").trim();
            }
          });
          tabularRows.push(rowObj);
        }
        return "\n";
      }
    }

    // Non-tabular Word table: convert rows into readable lines
    const linesFromRows = rows
      .map((cells) => {
        if (cells.length === 2 && /^\d+\.?$/.test(cells[0]) && /^[A-Ea-e]\.?$/.test(cells[1])) {
          return `${cells[0].replace(/\.$/, "")}. ${cells[1]}`;
        }
        return cells.filter(Boolean).join("\n");
      })
      .join("\n");

    return `<p>${linesFromRows.replace(/\n/g, "</p><p>")}</p>`;
  });

  return { tabularRows, remainingHtml };
}

export function extractStructuredTextFromDocxHtml(html: string): string {
  const cleaned = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");

  const listStack: Array<{ kind: "ol" | "ul"; count: number; alpha: boolean }> = [];
  const outputLines: string[] = [];

  const tokenRe =
    /(<\/?(?:ol|ul|li|p|h[1-6]|div|blockquote)\b[^>]*>)/gi;

  let lastIndex = 0;
  let currentBlockHtml = "";
  let inBlock = false;
  let blockPrefix = "";
  let blockIsNestedOption = false;

  const flushBlock = () => {
    if (!inBlock) return;
    const rawText = stripHtmlTags(currentBlockHtml);
    const lines = rawText
      .split("\n")
      .map((l) => normalizeWhitespace(l))
      .filter(Boolean);

    if (lines.length > 0) {
      const firstLine = lines[0];
      const hasQuestionOrOptPrefix =
        EXPLICIT_QUESTION_START_RE.test(firstLine) ||
        NUMBERED_QUESTION_START_RE.test(firstLine) ||
        OPTION_LINE_RE.test(firstLine) ||
        KEY_LINE_RE.test(firstLine) ||
        WEIGHT_LINE_RE.test(firstLine) ||
        EXPLANATION_LINE_RE.test(firstLine) ||
        TYPE_LINE_RE.test(firstLine);

      const finalFirstLine =
        blockPrefix && !hasQuestionOrOptPrefix
          ? `${blockPrefix}${firstLine}`
          : firstLine;

      const shouldCheckFormat =
        blockIsNestedOption || OPTION_LINE_RE.test(finalFirstLine);

      const firstWithMark =
        shouldCheckFormat &&
        isFormattedOptionFragment(currentBlockHtml, firstLine)
          ? `${finalFirstLine} ${DOCX_MARK_TOKEN}`
          : finalFirstLine;

      outputLines.push(firstWithMark);
      for (let i = 1; i < lines.length; i++) {
        outputLines.push(lines[i]);
      }
    }

    currentBlockHtml = "";
    inBlock = false;
    blockPrefix = "";
    blockIsNestedOption = false;
  };

  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(cleaned)) !== null) {
    const chunk = cleaned.slice(lastIndex, match.index);
    if (inBlock) {
      currentBlockHtml += chunk;
    } else if (chunk.trim()) {
      const plain = normalizeWhitespace(stripHtmlTags(chunk));
      if (plain) outputLines.push(plain);
    }

    const tag = match[1];
    const tagLower = tag.toLowerCase();

    if (tagLower.startsWith("<ol")) {
      flushBlock();
      const typeMatch = tag.match(/type=["']([aAiI1])["']/);
      const alpha = Boolean(typeMatch && /[aA]/.test(typeMatch[1]));
      listStack.push({ kind: "ol", count: 0, alpha });
    } else if (tagLower.startsWith("</ol")) {
      flushBlock();
      listStack.pop();
    } else if (tagLower.startsWith("<ul")) {
      flushBlock();
      listStack.push({ kind: "ul", count: 0, alpha: false });
    } else if (tagLower.startsWith("</ul")) {
      flushBlock();
      listStack.pop();
    } else if (tagLower.startsWith("<li")) {
      flushBlock();
      const top = listStack[listStack.length - 1];
      let prefix = "";
      let isNestedOpt = false;
      if (top && top.kind === "ol") {
        top.count += 1;
        if (listStack.length >= 2 || top.alpha) {
          if (top.count >= 1 && top.count <= 5) {
            prefix = `${String.fromCharCode(64 + top.count)}. `;
            isNestedOpt = true;
          }
        } else {
          prefix = `${top.count}. `;
        }
      }
      inBlock = true;
      currentBlockHtml = "";
      blockPrefix = prefix;
      blockIsNestedOption = isNestedOpt;
    } else if (tagLower.startsWith("</li")) {
      flushBlock();
    } else if (/^<(?:p|h[1-6]|div|blockquote)\b/i.test(tag)) {
      flushBlock();
      inBlock = true;
      currentBlockHtml = "";
      blockPrefix = "";
      blockIsNestedOption = false;
    } else if (/^<\/(?:p|h[1-6]|div|blockquote)/i.test(tag)) {
      flushBlock();
    }

    lastIndex = tokenRe.lastIndex;
  }

  const tail = cleaned.slice(lastIndex);
  if (inBlock) {
    currentBlockHtml += tail;
    flushBlock();
  } else if (tail.trim()) {
    const plain = normalizeWhitespace(stripHtmlTags(tail));
    if (plain) outputLines.push(plain);
  }

  return outputLines.join("\n");
}

export function parseQuestionsFromDocxHtml(
  html: string,
  fallbackRawText = ""
): ImportParseResult {
  const { tabularRows, remainingHtml } = tryParseDocxTables(html);

  const tabularResult =
    tabularRows.length > 0 ? parseQuestionsFromSpreadsheet(tabularRows) : null;

  const structuredText = extractStructuredTextFromDocxHtml(remainingHtml);
  const textResult = structuredText.trim()
    ? parseQuestionsFromText(structuredText)
    : null;

  if (tabularResult && textResult && textResult.soal.length > 0) {
    return buildParseResult(
      [...tabularResult.soal, ...textResult.soal],
      [...tabularResult.gagalDibaca, ...textResult.gagalDibaca]
    );
  }

  if (tabularResult && tabularResult.soal.length > 0) {
    return tabularResult;
  }

  if (textResult && textResult.soal.length > 0) {
    return textResult;
  }

  if (fallbackRawText.trim()) {
    return parseQuestionsFromText(fallbackRawText);
  }

  return textResult || parseQuestionsFromText("");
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

function cleanSpreadsheetOptionText(raw: string): string {
  return raw.replace(/^[A-Ea-e]\s*[.):]\s+/, "").trim();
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
      "teks soal",
      "opsi a",
      "opsi_a",
      "pilihan a",
      "pilihan_a",
      "a",
      "kunci",
      "kunci jawaban",
      "kunci_jawaban",
      "jawaban benar",
      "kj",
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
      "isi soal",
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
      cleanSpreadsheetOptionText(
        getColumnValue(row, ["opsi a", "opsi_a", "pilihan a", "pilihan_a", "a", "a.", "jawaban a"])
      ),
      cleanSpreadsheetOptionText(
        getColumnValue(row, ["opsi b", "opsi_b", "pilihan b", "pilihan_b", "b", "b.", "jawaban b"])
      ),
      cleanSpreadsheetOptionText(
        getColumnValue(row, ["opsi c", "opsi_c", "pilihan c", "pilihan_c", "c", "c.", "jawaban c"])
      ),
      cleanSpreadsheetOptionText(
        getColumnValue(row, ["opsi d", "opsi_d", "pilihan d", "pilihan_d", "d", "d.", "jawaban d"])
      ),
      cleanSpreadsheetOptionText(
        getColumnValue(row, ["opsi e", "opsi_e", "pilihan e", "pilihan_e", "e", "e.", "jawaban e"])
      ),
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
      "kunci_jawaban",
      "kunci soal",
      "kunci",
      "jawaban benar",
      "jawaban_benar",
      "jawaban yang benar",
      "jawaban",
      "kj",
      "key",
      "answer",
      "correct",
      "correct answer",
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
