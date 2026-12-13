import { redirect } from "next/navigation";
import { getVerifiedLayoutUser } from "../actions/profile";
import RoleLayout, { MenuItem } from "../components/RoleLayout";

const SISWA_MENU: MenuItem[] = [
  { href: "/siswa/dashboard", label: "Dashboard" },
  { href: "/siswa/materi", label: "Materi Pembelajaran" },
  { href: "/siswa/tugas", label: "Tugas & Pengumpulan" },
  { href: "/siswa/asesment", label: "Asesment" },
  { href: "/siswa/nilai", label: "Nilai" },
  { href: "/siswa/profile", label: "Profile" },
];

export default async function SiswaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getVerifiedLayoutUser("siswa");

  if (user.redirectTo) {
    redirect(user.redirectTo);
  }

  return (
    <RoleLayout
      role="siswa"
      rolePrefix="siswa"
      roleBadge="SISWA"
      headerLabel="LEARNING MANAGEMENT SYSTEM"
      headerTitle="Dashboard Siswa"
      user={{
        nama: user.nama,
        roleLabel: "Siswa",
        fotoProfil: user.fotoProfil,
      }}
      menuItems={SISWA_MENU}
    >
      {children}
    </RoleLayout>
  );
}
