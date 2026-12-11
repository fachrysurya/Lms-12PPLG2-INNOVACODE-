export const DAFTAR_JURUSAN = [
  "PPLG",
  "MPLB",
  "TJKT",
  "DKV",
  "BDR",
  "Perhotelan",
] as const;

export type JurusanCode = (typeof DAFTAR_JURUSAN)[number];

export const LABEL_JURUSAN: Record<JurusanCode, string> = {
  PPLG: "PPLG - Pengembangan Perangkat Lunak dan Gim",
  MPLB: "MPLB - Manajemen Perkantoran dan Layanan Bisnis",
  TJKT: "TJKT - Teknik Jaringan Komputer dan Telekomunikasi",
  DKV: "DKV - Desain Komunikasi Visual",
  BDR: "BDR - Bisnis Digital dan Retail",
  Perhotelan: "Perhotelan",
};

export const JURUSAN_MAPEL_OPTIONS = [
  "Semua Jurusan",
  ...DAFTAR_JURUSAN,
] as const;

export type JurusanMapel = (typeof JURUSAN_MAPEL_OPTIONS)[number];

export const DAFTAR_TINGKAT = ["X", "XI", "XII"] as const;
export type TingkatKelas = (typeof DAFTAR_TINGKAT)[number];

export const DAFTAR_PROGRAM_KELAS = ["Reguler", "Plus"] as const;
export type ProgramKelas = (typeof DAFTAR_PROGRAM_KELAS)[number];

export const DAFTAR_PROGRAM_MAPEL = [
  "Reguler & Plus",
  "Reguler",
  "Plus",
] as const;
export type ProgramMapel = (typeof DAFTAR_PROGRAM_MAPEL)[number];

export const DAFTAR_KELOMPOK_MAPEL = [
  "Umum",
  "Kejuruan",
  "Muatan Lokal",
] as const;
export type KelompokMapel = (typeof DAFTAR_KELOMPOK_MAPEL)[number];

export type MasterMapelItem = {
  namaMapel: string;
  kodeDasar: string;
  kelompok: KelompokMapel;
  jurusan: JurusanMapel;
  khususPlus?: boolean;
};

export const MASTER_MATA_PELAJARAN: MasterMapelItem[] = [
  // ================= UMUM (Semua Jurusan) =================
  {
    namaMapel: "Pendidikan Agama dan Budi Pekerti",
    kodeDasar: "PABP",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Pendidikan Pancasila",
    kodeDasar: "PPKN",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Bahasa Indonesia",
    kodeDasar: "BIND",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Matematika",
    kodeDasar: "MTK",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Bahasa Inggris",
    kodeDasar: "BING",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Sejarah",
    kodeDasar: "SEJ",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)",
    kodeDasar: "PJOK",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Seni Budaya",
    kodeDasar: "SBD",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Informatika",
    kodeDasar: "INF",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Projek Ilmu Pengetahuan Alam dan Sosial (IPAS)",
    kodeDasar: "IPAS",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Projek Kreatif dan Kewirausahaan (PKK)",
    kodeDasar: "PKK",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Bimbingan Konseling",
    kodeDasar: "BK",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "English Conversation & TOEFL Preparation (Plus)",
    kodeDasar: "BING-PLUS",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
    khususPlus: true,
  },
  {
    namaMapel: "Leadership & Character Building (Plus)",
    kodeDasar: "LCB-PLUS",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
    khususPlus: true,
  },
  {
    namaMapel: "Kelas Industri & Persiapan Karier (Plus)",
    kodeDasar: "IND-PLUS",
    kelompok: "Umum",
    jurusan: "Semua Jurusan",
    khususPlus: true,
  },

  // ================= MUATAN LOKAL (Semua Jurusan) =================
  {
    namaMapel: "Bahasa Sunda",
    kodeDasar: "BSUN",
    kelompok: "Muatan Lokal",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Pendidikan Lingkungan Hidup",
    kodeDasar: "PLH",
    kelompok: "Muatan Lokal",
    jurusan: "Semua Jurusan",
  },
  {
    namaMapel: "Tahfidz & Literasi Keagamaan",
    kodeDasar: "TAHF",
    kelompok: "Muatan Lokal",
    jurusan: "Semua Jurusan",
  },

  // ================= KEJURUAN PPLG =================
  {
    namaMapel: "Dasar-Dasar PPLG",
    kodeDasar: "PPLG-DD",
    kelompok: "Kejuruan",
    jurusan: "PPLG",
  },
  {
    namaMapel: "Pemrograman Dasar",
    kodeDasar: "PPLG-PD",
    kelompok: "Kejuruan",
    jurusan: "PPLG",
  },
  {
    namaMapel: "Basis Data",
    kodeDasar: "PPLG-BD",
    kelompok: "Kejuruan",
    jurusan: "PPLG",
  },
  {
    namaMapel: "Pemrograman Berorientasi Objek (PBO)",
    kodeDasar: "PPLG-PBO",
    kelompok: "Kejuruan",
    jurusan: "PPLG",
  },
  {
    namaMapel: "Pemrograman Web dan Perangkat Bergerak",
    kodeDasar: "PPLG-PWPB",
    kelompok: "Kejuruan",
    jurusan: "PPLG",
  },
  {
    namaMapel: "Pemrograman Gim",
    kodeDasar: "PPLG-GIM",
    kelompok: "Kejuruan",
    jurusan: "PPLG",
  },
  {
    namaMapel: "Pengujian dan Implementasi Perangkat Lunak",
    kodeDasar: "PPLG-QA",
    kelompok: "Kejuruan",
    jurusan: "PPLG",
  },
  {
    namaMapel: "Fullstack Web Development (Plus)",
    kodeDasar: "PPLG-FS-PLUS",
    kelompok: "Kejuruan",
    jurusan: "PPLG",
    khususPlus: true,
  },
  {
    namaMapel: "Mobile App & Cloud Deployment (Plus)",
    kodeDasar: "PPLG-MOB-PLUS",
    kelompok: "Kejuruan",
    jurusan: "PPLG",
    khususPlus: true,
  },

  // ================= KEJURUAN MPLB =================
  {
    namaMapel: "Dasar-Dasar Manajemen Perkantoran dan Layanan Bisnis",
    kodeDasar: "MPLB-DD",
    kelompok: "Kejuruan",
    jurusan: "MPLB",
  },
  {
    namaMapel: "Teknologi Perkantoran",
    kodeDasar: "MPLB-TP",
    kelompok: "Kejuruan",
    jurusan: "MPLB",
  },
  {
    namaMapel: "Korespondensi dan Kearsipan Digital",
    kodeDasar: "MPLB-KKD",
    kelompok: "Kejuruan",
    jurusan: "MPLB",
  },
  {
    namaMapel: "Pengelolaan Humas dan Keprotokolan",
    kodeDasar: "MPLB-HUMAS",
    kelompok: "Kejuruan",
    jurusan: "MPLB",
  },
  {
    namaMapel: "Pengelolaan Administrasi Keuangan",
    kodeDasar: "MPLB-KEU",
    kelompok: "Kejuruan",
    jurusan: "MPLB",
  },
  {
    namaMapel: "Pengelolaan Sarana dan Prasarana",
    kodeDasar: "MPLB-SARPRAS",
    kelompok: "Kejuruan",
    jurusan: "MPLB",
  },
  {
    namaMapel: "Administrasi Perkantoran Modern & ERP (Plus)",
    kodeDasar: "MPLB-ERP-PLUS",
    kelompok: "Kejuruan",
    jurusan: "MPLB",
    khususPlus: true,
  },
  {
    namaMapel: "Business Correspondence & Office Automation (Plus)",
    kodeDasar: "MPLB-OA-PLUS",
    kelompok: "Kejuruan",
    jurusan: "MPLB",
    khususPlus: true,
  },

  // ================= KEJURUAN TJKT =================
  {
    namaMapel: "Dasar-Dasar Teknik Jaringan Komputer dan Telekomunikasi",
    kodeDasar: "TJKT-DD",
    kelompok: "Kejuruan",
    jurusan: "TJKT",
  },
  {
    namaMapel: "Teknologi Jaringan Berbasis Luas (WAN)",
    kodeDasar: "TJKT-WAN",
    kelompok: "Kejuruan",
    jurusan: "TJKT",
  },
  {
    namaMapel: "Administrasi Infrastruktur Jaringan (AIJ)",
    kodeDasar: "TJKT-AIJ",
    kelompok: "Kejuruan",
    jurusan: "TJKT",
  },
  {
    namaMapel: "Administrasi Sistem Jaringan (ASJ)",
    kodeDasar: "TJKT-ASJ",
    kelompok: "Kejuruan",
    jurusan: "TJKT",
  },
  {
    namaMapel: "Teknologi Layanan Jaringan (TLJ)",
    kodeDasar: "TJKT-TLJ",
    kelompok: "Kejuruan",
    jurusan: "TJKT",
  },
  {
    namaMapel: "Keamanan Jaringan dan Cyber Security",
    kodeDasar: "TJKT-SEC",
    kelompok: "Kejuruan",
    jurusan: "TJKT",
  },
  {
    namaMapel: "Fiber Optic & MikroTik Academy (Plus)",
    kodeDasar: "TJKT-MTK-PLUS",
    kelompok: "Kejuruan",
    jurusan: "TJKT",
    khususPlus: true,
  },
  {
    namaMapel: "Cloud Infrastructure & DevOps Dasar (Plus)",
    kodeDasar: "TJKT-CLD-PLUS",
    kelompok: "Kejuruan",
    jurusan: "TJKT",
    khususPlus: true,
  },

  // ================= KEJURUAN DKV =================
  {
    namaMapel: "Dasar-Dasar Desain Komunikasi Visual",
    kodeDasar: "DKV-DD",
    kelompok: "Kejuruan",
    jurusan: "DKV",
  },
  {
    namaMapel: "Desain Grafis Percetakan",
    kodeDasar: "DKV-DGP",
    kelompok: "Kejuruan",
    jurusan: "DKV",
  },
  {
    namaMapel: "Fotografi dan Videografi",
    kodeDasar: "DKV-FV",
    kelompok: "Kejuruan",
    jurusan: "DKV",
  },
  {
    namaMapel: "Desain Media Interaktif",
    kodeDasar: "DKV-DMI",
    kelompok: "Kejuruan",
    jurusan: "DKV",
  },
  {
    namaMapel: "Animasi 2D dan 3D",
    kodeDasar: "DKV-ANIM",
    kelompok: "Kejuruan",
    jurusan: "DKV",
  },
  {
    namaMapel: "Tipografi dan Branding",
    kodeDasar: "DKV-BRND",
    kelompok: "Kejuruan",
    jurusan: "DKV",
  },
  {
    namaMapel: "UI/UX Design & Motion Graphics (Plus)",
    kodeDasar: "DKV-UIUX-PLUS",
    kelompok: "Kejuruan",
    jurusan: "DKV",
    khususPlus: true,
  },
  {
    namaMapel: "Creative Studio & Portfolio Production (Plus)",
    kodeDasar: "DKV-STD-PLUS",
    kelompok: "Kejuruan",
    jurusan: "DKV",
    khususPlus: true,
  },

  // ================= KEJURUAN BDR =================
  {
    namaMapel: "Dasar-Dasar Pemasaran dan Bisnis Digital",
    kodeDasar: "BDR-DD",
    kelompok: "Kejuruan",
    jurusan: "BDR",
  },
  {
    namaMapel: "Marketing dan Riset Pasar",
    kodeDasar: "BDR-MKT",
    kelompok: "Kejuruan",
    jurusan: "BDR",
  },
  {
    namaMapel: "Bisnis Online dan E-Commerce",
    kodeDasar: "BDR-ECOM",
    kelompok: "Kejuruan",
    jurusan: "BDR",
  },
  {
    namaMapel: "Pengelolaan Bisnis Ritel",
    kodeDasar: "BDR-RTL",
    kelompok: "Kejuruan",
    jurusan: "BDR",
  },
  {
    namaMapel: "Content Marketing dan Media Sosial",
    kodeDasar: "BDR-SMM",
    kelompok: "Kejuruan",
    jurusan: "BDR",
  },
  {
    namaMapel: "Komunikasi Bisnis dan Layanan Pelanggan",
    kodeDasar: "BDR-CS",
    kelompok: "Kejuruan",
    jurusan: "BDR",
  },
  {
    namaMapel: "Digital Ads & Live Commerce Strategy (Plus)",
    kodeDasar: "BDR-ADS-PLUS",
    kelompok: "Kejuruan",
    jurusan: "BDR",
    khususPlus: true,
  },
  {
    namaMapel: "Retail Analytics & Marketplace Mastery (Plus)",
    kodeDasar: "BDR-ANL-PLUS",
    kelompok: "Kejuruan",
    jurusan: "BDR",
    khususPlus: true,
  },

  // ================= KEJURUAN PERHOTELAN =================
  {
    namaMapel: "Dasar-Dasar Perhotelan",
    kodeDasar: "HTL-DD",
    kelompok: "Kejuruan",
    jurusan: "Perhotelan",
  },
  {
    namaMapel: "Front Office (Kantor Depan)",
    kodeDasar: "HTL-FO",
    kelompok: "Kejuruan",
    jurusan: "Perhotelan",
  },
  {
    namaMapel: "Housekeeping (Tata Graha)",
    kodeDasar: "HTL-HK",
    kelompok: "Kejuruan",
    jurusan: "Perhotelan",
  },
  {
    namaMapel: "Laundry (Binatu)",
    kodeDasar: "HTL-LN",
    kelompok: "Kejuruan",
    jurusan: "Perhotelan",
  },
  {
    namaMapel: "Food and Beverage Service",
    kodeDasar: "HTL-FB",
    kelompok: "Kejuruan",
    jurusan: "Perhotelan",
  },
  {
    namaMapel: "Hospitality Communication dan Bahasa Asing",
    kodeDasar: "HTL-HC",
    kelompok: "Kejuruan",
    jurusan: "Perhotelan",
  },
  {
    namaMapel: "Hotel Property Management System & Concierge (Plus)",
    kodeDasar: "HTL-PMS-PLUS",
    kelompok: "Kejuruan",
    jurusan: "Perhotelan",
    khususPlus: true,
  },
  {
    namaMapel: "International Hospitality & Barista Skills (Plus)",
    kodeDasar: "HTL-BAR-PLUS",
    kelompok: "Kejuruan",
    jurusan: "Perhotelan",
    khususPlus: true,
  },
];

export function normalizeJurusan(jurusan?: string | null): string {
  const cleaned = String(jurusan ?? "").trim();
  if (!cleaned) return "";
  const upper = cleaned.toUpperCase();
  if (upper === "RPL" || upper === "PPLG") return "PPLG";
  if (upper === "MPLB" || upper === "OTKP") return "MPLB";
  if (upper === "TJKT" || upper === "TKJ") return "TJKT";
  if (upper === "DKV" || upper === "MM") return "DKV";
  if (upper === "BDR" || upper === "BDP") return "BDR";
  if (upper === "PERHOTELAN" || upper === "HTL") return "Perhotelan";
  if (upper === "SEMUA JURUSAN") return "Semua Jurusan";
  return cleaned;
}

export function inferJurusanFromNamaKelas(namaKelas?: string | null): string {
  const upper = String(namaKelas ?? "").toUpperCase();
  if (!upper) return "";
  if (upper.includes("PPLG") || upper.includes("RPL")) return "PPLG";
  if (upper.includes("MPLB") || upper.includes("OTKP")) return "MPLB";
  if (upper.includes("TJKT") || upper.includes("TKJ")) return "TJKT";
  if (upper.includes("DKV") || upper.includes("MM")) return "DKV";
  if (upper.includes("BDR") || upper.includes("BDP")) return "BDR";
  if (upper.includes("PERHOTELAN") || upper.includes("HTL")) return "Perhotelan";
  return "";
}

export function isJurusanValid(jurusan?: string | null): boolean {
  const normalized = normalizeJurusan(jurusan);
  return DAFTAR_JURUSAN.includes(normalized as JurusanCode);
}

export function isJurusanMapelValid(jurusan?: string | null): boolean {
  const normalized = normalizeJurusan(jurusan);
  return JURUSAN_MAPEL_OPTIONS.includes(normalized as JurusanMapel);
}

export function isProgramKelasValid(program: string): program is ProgramKelas {
  return DAFTAR_PROGRAM_KELAS.includes(program as ProgramKelas);
}

export function isProgramMapelValid(program: string): program is ProgramMapel {
  return DAFTAR_PROGRAM_MAPEL.includes(program as ProgramMapel);
}

export function getMasterMapelFiltered(params: {
  jurusan?: string;
  kelompok?: string;
  programKelas?: string;
}): MasterMapelItem[] {
  const jurusan = normalizeJurusan(params.jurusan || "Semua Jurusan");
  const kelompok = (params.kelompok || "").trim();
  const programKelas = (params.programKelas || "Reguler & Plus").trim();

  return MASTER_MATA_PELAJARAN.filter((item) => {
    if (kelompok && item.kelompok !== kelompok) {
      return false;
    }

    if (kelompok === "Kejuruan") {
      if (jurusan === "Semua Jurusan" || item.jurusan !== jurusan) {
        return false;
      }
    } else if (jurusan && jurusan !== "Semua Jurusan") {
      if (item.jurusan !== "Semua Jurusan" && item.jurusan !== jurusan) {
        return false;
      }
    } else if (item.jurusan !== "Semua Jurusan") {
      return false;
    }

    if (item.khususPlus && programKelas !== "Plus") {
      return false;
    }

    return true;
  });
}

export function findMasterMapel(params: {
  namaMapel: string;
  jurusan: string;
  kelompok: string;
  programKelas: string;
}): MasterMapelItem | null {
  const nama = params.namaMapel.trim();
  const jurusan = normalizeJurusan(params.jurusan);
  const kelompok = params.kelompok.trim();
  const programKelas = params.programKelas.trim();

  if (!nama || !kelompok || !isProgramMapelValid(programKelas)) {
    return null;
  }

  const found = MASTER_MATA_PELAJARAN.find(
    (item) => item.namaMapel === nama && item.kelompok === kelompok
  );
  if (!found) {
    return null;
  }

  if (found.khususPlus && programKelas !== "Plus") {
    return null;
  }

  if (found.kelompok === "Kejuruan") {
    if (!isJurusanValid(jurusan) || found.jurusan !== jurusan) {
      return null;
    }
  } else if (!isJurusanMapelValid(jurusan)) {
    return null;
  }

  return found;
}

export function buildKodeMapel(params: {
  master: MasterMapelItem;
  jurusan: string;
  programKelas: string;
}): string {
  const jurusan = normalizeJurusan(params.jurusan);
  const parts: string[] = [params.master.kodeDasar];

  if (
    params.master.jurusan === "Semua Jurusan" &&
    jurusan !== "Semua Jurusan"
  ) {
    parts.push(jurusan.toUpperCase());
  }

  if (params.programKelas === "Reguler") {
    parts.push("REG");
  } else if (
    params.programKelas === "Plus" &&
    !params.master.kodeDasar.endsWith("-PLUS")
  ) {
    parts.push("PLUS");
  }

  return parts.join("-").toUpperCase();
}

export type MapelFilterable = {
  namaMapel?: string;
  jurusan?: string;
  programKelas?: string;
  kelompok?: string;
  aktif?: boolean;
};

export type KelasFilterable = {
  namaKelas: string;
  jurusan?: string;
  programKelas?: string;
};

export function filterMapelUntukKelas(
  dbMapel: MapelFilterable[],
  kelasList: KelasFilterable[],
  selectedKelasNama: string
): string[] {
  const kelasObj = kelasList.find((k) => k.namaKelas === selectedKelasNama);
  const kelasJurusan = kelasObj
    ? normalizeJurusan(kelasObj.jurusan || "")
    : "";
  const kelasProgram = kelasObj?.programKelas || "Reguler";

  const activeDbMapel = dbMapel.filter((m) => m.aktif !== false && m.namaMapel);
  const source: MapelFilterable[] =
    activeDbMapel.length > 0
      ? activeDbMapel
      : MASTER_MATA_PELAJARAN.map((m) => ({
          namaMapel: m.namaMapel,
          jurusan: m.jurusan,
          programKelas: m.khususPlus ? "Plus" : "Reguler & Plus",
          kelompok: m.kelompok,
          aktif: true,
        }));

  const matched = source.filter((item) => {
    if (!kelasObj) return true;
    const mapelJurusan = normalizeJurusan(item.jurusan || "Semua Jurusan");
    const mapelProgram = item.programKelas || "Reguler & Plus";

    const cocokJurusan =
      mapelJurusan === "Semua Jurusan" || mapelJurusan === kelasJurusan;
    const cocokProgram =
      mapelProgram === "Reguler & Plus" || mapelProgram === kelasProgram;

    return cocokJurusan && cocokProgram;
  });

  const list = matched.length > 0 ? matched : source;
  return Array.from(
    new Set(list.map((item) => String(item.namaMapel || "").trim()).filter(Boolean))
  );
}
