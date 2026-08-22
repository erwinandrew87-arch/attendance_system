export interface SubMenuDefinition {
  id: string;
  label: string;
}

export interface MainMenuDefinition {
  id: string;
  label: string;
  subMenus: SubMenuDefinition[];
}

export const ADMIN_MENU_HIERARCHY: MainMenuDefinition[] = [
  {
    id: "operasional",
    label: "Operasional",
    subMenus: [
      { id: "inventaris", label: "Inventaris" },
      { id: "pengajuan_barang", label: "Persetujuan Barang" },
      { id: "pemesanan_ruangan", label: "Pemesanan Ruangan" },
    ],
  },
  {
    id: "absensi_kinerja",
    label: "Absensi & Kinerja",
    subMenus: [
      { id: "upload_csv", label: "Upload CSV Absensi" },
      { id: "kinerja_staff", label: "Performa / Kinerja Staff" },
      { id: "riwayat_laporan", label: "Riwayat Laporan Absensi" },
    ],
  },
  {
    id: "kepegawaian",
    label: "Kepegawaian",
    subMenus: [
      { id: "manajemen_karyawan", label: "Manajemen Karyawan" },
      { id: "persetujuan_cuti", label: "Persetujuan Cuti" },
    ],
  },
  {
    id: "tugas_kegiatan",
    label: "Tugas & Kegiatan",
    subMenus: [
      { id: "semua_tugas", label: "Semua Tugas & Review" },
      { id: "tugas_tertunda", label: "Tugas Tertunda" },
      { id: "kalender_bulanan", label: "Kalender Kegiatan Bulanan" },
    ],
  },
  {
    id: "pengaturan",
    label: "Pengaturan & Sistem",
    subMenus: [
      { id: "kategori_sub", label: "Kategori & Bagian" },
      { id: "pengumuman", label: "Pengumuman Kantor" },
      { id: "kelola_admin", label: "Kelola Admin" },
    ],
  },
];

export function getDefaultAdminPermissions(): string[] {
  // Default to all sub-menu IDs checked for new admins
  const allSub: string[] = [];
  for (const main of ADMIN_MENU_HIERARCHY) {
    for (const sub of main.subMenus) {
      allSub.push(sub.id);
    }
  }
  return allSub;
}
