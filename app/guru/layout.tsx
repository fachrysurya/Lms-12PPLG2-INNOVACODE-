import { redirect } from "next/navigation";
import { getVerifiedLayoutUser } from "../actions/profile";
import RoleLayout, { MenuItem } from "../components/RoleLayout";

const GURU_MENU: MenuItem[] = [
  { href: "/guru/dashboard", label: "Dashboard" },
  { href: "/guru/materi", label: "Materi Pembelajaran" },
  { href: "/guru/tugas", label: "Tugas" },
  { href: "/guru/asesmen", label: "Asesmen" },
  { href: "/guru/nilai", label: "Nilai" },
  { href: "/guru/download-data", label: "Download Data" },
  { href: "/guru/profile", label: "Profile" },
];

export default async function GuruLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getVerifiedLayoutUser("guru");

  if (user.redirectTo) {
    redirect(user.redirectTo);
  }

  const roleLabel = user.mataPelajaran
    ? `Guru · ${user.mataPelajaran}`
    : "Guru";
  const headerTitle = user.mataPelajaran
    ? `Dashboard Guru — ${user.mataPelajaran}`
    : "Dashboard Guru";

  return (
    <RoleLayout
      role="guru"
      rolePrefix="guru"
      roleBadge="GURU"
      headerLabel="LEARNING MANAGEMENT SYSTEM"
      headerTitle={headerTitle}
      user={{
        nama: user.nama,
        roleLabel,
        fotoProfil: user.fotoProfil,
      }}
      menuItems={GURU_MENU}
    >
      {children}
    </RoleLayout>
  );
}
