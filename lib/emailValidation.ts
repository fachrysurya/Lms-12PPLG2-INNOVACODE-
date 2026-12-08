export type EmailRole =
  | "admin"
  | "guru"
  | "siswa"
  | "kurikulum"
  | "kepala-sekolah";

const STAFF_ALLOWED_DOMAINS = ["gmail.com", "citranegara.sch.id"] as const;
const SISWA_ALLOWED_DOMAINS = ["gmail.com"] as const;

// Regex ketat: local-part valid (tanpa spasi/@) + '@' + domain valid dengan TLD
const STRICT_EMAIL_RE =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function getAllowedEmailDomains(role: EmailRole): readonly string[] {
  if (role === "siswa") {
    return SISWA_ALLOWED_DOMAINS;
  }
  return STAFF_ALLOWED_DOMAINS;
}

/**
 * Memvalidasi email secara ketat berdasarkan format dan domain sesuai role.
 * Mengembalikan pesan error jika tidak valid, atau null jika valid.
 */
export function validateEmailByRole(
  rawEmail: string,
  role: EmailRole
): string | null {
  const email = normalizeEmail(rawEmail);

  if (!email) {
    return "Email wajib diisi.";
  }

  if (!STRICT_EMAIL_RE.test(email)) {
    return "Format email tidak valid.";
  }

  const parts = email.split("@");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return "Format email tidak valid.";
  }

  const domain = parts[1];
  const allowedDomains = getAllowedEmailDomains(role);

  if (!allowedDomains.includes(domain)) {
    if (role === "siswa") {
      return "Siswa hanya diperbolehkan menggunakan email @gmail.com.";
    }
    return "Email harus menggunakan domain @gmail.com atau @citranegara.sch.id.";
  }

  return null;
}

export function getEmailPlaceholderByRole(role: EmailRole): string {
  if (role === "siswa") {
    return "Contoh: nama@gmail.com";
  }
  return "Contoh: nama@gmail.com atau nama@citranegara.sch.id";
}
