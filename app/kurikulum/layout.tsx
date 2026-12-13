import { redirect } from "next/navigation";
import { getVerifiedLayoutUser } from "../actions/profile";
import RoleLayout, { MenuItem } from "../components/RoleLayout";

const KURIKULUM_MENU: MenuItem[] = [
  { href: "/kurikulum/dashboard", label: "Dashboard" },
  {
    href: "/kurikulum/data-sekolah",
    label: "Data Sekolah",
    extraMatchPrefixes: [
      "/kurikulum/data-siswa",
      "/kurikulum/data-guru",
      "/kurikulum/data-kelas",
      "/kurikulum/data-kurikulum",
    ],
  },
  { href: "/kurikulum/mata-pelajaran", label: "Mata Pelajaran" },
  { href: "/kurikulum/jadwal", label: "Jadwal Pelajaran" },
  { href: "/kurikulum/laporan", label: "Laporan" },
  { href: "/kurikulum/profile", label: "Profile" },
];

export default async function KurikulumLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getVerifiedLayoutUser("kurikulum");

  if (user.redirectTo) {
    redirect(user.redirectTo);
  }

  return (
    <RoleLayout
      role="kurikulum"
      rolePrefix="kurikulum"
      roleBadge="KURIKULUM"
      headerLabel="LEARNING MANAGEMENT SYSTEM"
      headerTitle="Dashboard Kurikulum"
      user={{
        nama: user.nama,
        roleLabel: "Kurikulum",
        fotoProfil: user.fotoProfil,
      }}
      menuItems={KURIKULUM_MENU}
    >
      {children}
    </RoleLayout>
  );
}
