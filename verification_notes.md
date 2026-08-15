# Verification Notes

- 2026-08-15: Screenshot `/mockup/staff?from_webdev=1` menampilkan form login Staff dengan field **Kode akses staff** dan tombol **Masuk sebagai Staff**, sehingga route tidak langsung membuka dashboard tanpa kode.
- 2026-08-15: Screenshot `/admin?from_webdev=1` menampilkan identitas Admin Erwin Andrew, tombol **Keluar** di header, dan menu **Chat** di sidebar.
- 2026-08-15: `pnpm test --run` lulus: 4 test files, 11 tests.
- 2026-08-15: `pnpm exec tsc --noEmit` lulus.
- 2026-08-15: `pnpm build` lulus; hanya ada peringatan ukuran chunk Vite.
- 2026-08-15: Database migration untuk `task_categories.subCategoryName` nullable berhasil diterapkan sebelumnya; tidak ada data booking atau pengajuan yang dihapus.
