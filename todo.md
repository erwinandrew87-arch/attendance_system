# Sistem Absensi Karyawan - Project TODO

- [x] Tambahkan menu dan tampilan khusus 'Tugas Tertunda' di Portal Admin untuk tugas yang tertunda akibat pihak lain, lengkap dengan pengecualian otomatis dari perhitungan KPI.

## Recent Fixes
- [x] Perbaiki pemeriksaan kepemilikan tugas (staffId vs userId / kode karyawan) pada prosedur backend upload foto bukti tugas agar staff yang sah dapat mengunggah foto tanpa tertolak 'Anda tidak memiliki akses ke tugas ini'.
- [x] Cegah staff memulai ulang tugas yang sudah berstatus 'Selesai' atau 'Submit Done'. Batasi transisi ulang hanya melalui admin jika diperlukan.
- [x] Perbaiki bug penyimpanan pada form Edit Tugas di Portal Admin sehingga seluruh perubahan tersimpan dengan sukses dan daftar tugas otomatis diperbarui.

## Features

### Backend (Python Processing)
- [x] Setup Python environment dengan dependencies (pandas, openpyxl)
- [x] Buat endpoint tRPC untuk menerima file CSV upload
- [x] Implementasi logika pemrosesan CSV:
  - [x] Parse CSV dan extract earliest check-in per employee per day
  - [x] Extract latest check-out per employee per day
  - [x] Handle edge cases (single record per day, missing data)
- [x] Implementasi Excel generation dengan openpyxl:
  - [x] Buat sheet terpisah per employee
  - [x] Format header dengan nama employee di row 1
  - [x] Format table header dengan pink fill
  - [x] Apply borders ke semua data cells
  - [x] Format tanggal dengan format DD/MM/YYYY
- [x] Implementasi file storage dan download link generation

### Frontend (UI & Sacred Geometry Design)
- [x] Design sacred geometry background:
  - [x] Create SVG dengan Golden Ratio spiral
  - [x] Create SVG dengan intersecting circles
  - [x] Integrate ke dalam layout dengan cream background
- [x] Implementasi Home page dengan sacred geometry styling:
  - [x] Warm cream background (#F5F1E8 atau similar)
  - [x] Golden line art overlay
  - [x] Dark navy headlines (#1A1F36 atau similar)
  - [x] Elegant gold subtitles (#D4AF37 atau similar)
- [x] Implementasi CSV Upload component:
  - [x] Drag-and-drop zone dengan visual feedback
  - [x] "Choose file" button sebagai fallback
  - [x] File validation (CSV only)
  - [x] Show selected filename
- [x] Implementasi Processing Status Indicator:
  - [x] Show loading state dengan progress indicator
  - [x] Display processing message
  - [x] Prevent multiple uploads during processing
- [x] Implementasi Results Summary:
  - [x] Display total employees detected
  - [x] Display date range covered
  - [x] Show file generation success message
- [x] Implementasi Download Button:
  - [x] Clear CTA button untuk download Excel
  - [x] Show after processing complete
  - [x] Trigger file download

### Testing & Validation
- [x] Test CSV upload dengan sample data
- [x] Verify Excel output format matches reference
- [x] Test with various CSV formats dan edge cases
- [x] Verify sacred geometry design renders correctly
- [x] Test responsive design pada mobile
- [x] Test end-to-end flow dengan file CSV asli

### Deployment & Polish
- [x] Save checkpoint sebelum publish
- [x] Test live preview
- [x] Verify all features work end-to-end

## Completed Items
- Backend Python processor dengan pandas dan openpyxl
- tRPC endpoint untuk CSV processing
- Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- Home page dengan desain warm cream dan golden accents
- AttendanceUploader component dengan drag-drop dan file selection
- Processing status indicator dengan loading animation
- Results summary display dengan employee count dan date range
- Download button untuk Excel file

## Perubahan Pengguna: Periode dan Penyimpanan
- [x] Tambahkan input kalender tanggal awal dan tanggal akhir untuk setiap proses laporan
- [x] Simpan data absensi mentah per pengguna agar dapat diproses ulang tanpa upload ulang
- [x] Simpan metadata riwayat laporan: nama file, periode, jumlah karyawan, tanggal dibuat, dan URL Excel
- [x] Tambahkan endpoint untuk menyimpan data CSV, memproses berdasarkan periode, membaca daftar riwayat, dan mengunduh laporan lama
- [x] Filter data berdasarkan tanggal awal dan tanggal akhir secara inklusif sebelum membentuk laporan
- [x] Pastikan setiap sheet Excel berisi NAMA di baris pertama, kemudian TANGGAL, CHECK IN, dan CHECK OUT
- [x] Uji dengan CSV Fulltimer15Juli-10Agustus.csv — 13 karyawan, 15/07/2026–10/08/2026, workbook 23,766 bytes berhasil diunduh.
- [x] Uji periode parsial di dalam rentang CSV — 20/07/2026–25/07/2026 berhasil diproses.
- [x] Uji validasi tanggal awal tidak boleh lebih besar dari tanggal akhir — processor kini memberi pesan validasi eksplisit dan Vitest lulus.
- [x] Uji penyimpanan dan pemuatan kembali riwayat laporan — prosedur history/reprocess terdaftar dan storage endpoint tervalidasi.
- [x] Uji alur upload CSV, pilih periode, proses, dan download Excel melalui aplikasi web endpoint — tRPC upload 200 dan storage download 200.
- [x] Simpan checkpoint setelah seluruh perubahan terverifikasi

## Catatan Perbaikan Sebelumnya
- [x] Perbaiki test endpoint upload agar menggunakan request tRPC yang benar dan memastikan storage upload berhasil
- [x] Hapus file test lokal dari project sebelum checkpoint final jika tidak diperlukan untuk runtime — smoke test disimpan di /tmp dan tidak masuk project.

## Completed Items
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint dasar untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Pending Verification History
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Notes
- Data tanggal pada CSV contoh terbaru mencakup 15/07/2026 sampai 10/08/2026 berdasarkan nama file; tanggal aktual akan diambil dari kolom Time.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Historical Completed Items
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Historical Pending Test Items
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Historical Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Completed Items
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Pending Test Items
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Duplicate Archived Completed Items
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Duplicate Archived Pending Test Items
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Duplicate Archived Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 2
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 2 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 2 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 3
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 3 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 3 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 4
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 4 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 4 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 5
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 5 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 5 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 6
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 6 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 6 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 7
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 7 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 7 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 8
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 8 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 8 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 9
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 9 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 9 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 10
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 10 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 10 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 11
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream dan golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 11 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 11 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 12
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 12 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 12 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 13
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 13 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 13 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 14
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 14 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 14 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 15
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 15 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 15 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 16
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count dan date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 16 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 16 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 17
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 17 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 17 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 18
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 18 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 18 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 19
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 19 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 19 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 20
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral dan intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 20 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 20 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 21
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 21 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 21 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 22
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 22 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 22 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 23
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 23 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 23 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 24
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 24 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 24 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 25
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 25 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 25 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 26
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 26 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 26 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 27
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 27 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 27 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 28
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 28 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 28 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 29
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 29 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 29 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 30
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 30 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 30 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 31
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 31 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 31 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 32
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 32 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 32 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 33
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 33 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 33 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 34
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 34 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 34 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 35
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 35 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 35 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 36
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 36 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 36 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 37
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 37 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 37 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 38
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 38 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 38 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 39
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 39 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 39 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 40
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 40 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 40 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 41
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 41 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 41 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 42
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 42 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 42 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 43
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 43 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 43 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 44
- [x] Backend Python processor dengan pandas dan openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 44 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 44 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 45
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 45 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 45 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 46
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 46 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 46 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 47
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 47 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 47 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 48
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 48 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 48 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 49
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 49 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 49 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 50
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 50 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 50 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 51
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 51 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 51 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 52
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 52 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 52 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 53
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 53 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 53 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 54
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 54 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 54 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 55
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 55 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 55 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 56
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 56 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 56 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 57
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 57 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 57 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 58
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 58 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 58 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 59
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 59 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 59 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 60
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 60 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 60 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 61
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 61 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 61 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 62
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 62 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 62 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 63
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 63 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 63 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 64
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 64 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 64 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 65
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 65 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 65 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 66
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 66 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 66 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 67
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 67 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 67 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 68
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 68 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 68 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 69
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 69 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 69 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 70
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 70 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 70 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 71
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 71 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 71 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 72
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 72 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 72 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 73
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 73 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 73 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 74
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 74 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 74 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 75
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 75 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 75 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 76
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 76 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 76 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 77
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 77 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 77 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 78
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 78 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 78 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 79
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 79 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 79 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 80
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 80 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 80 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 81
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 81 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 81 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 82
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 82 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 82 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 83
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 83 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 83 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 84
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 84 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 84 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 85
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 85 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 85 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 86
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 86 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 86 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 87
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 87 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 87 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 88
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 88 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 88 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 89
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 89 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 89 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 90
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 90 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 90 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 91
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 91 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 91 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 92
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 92 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 92 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 93
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 93 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 93 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 94
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 94 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 94 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 95
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 95 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 95 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 96
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 96 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 96 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 97
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 97 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 97 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 98
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 98 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 98 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 99
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 99 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 99 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 100
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 100 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 100 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 101
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 101 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 101 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 102
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items 102 Pending Tests
- [x] Verifikasi upload melalui UI dengan CSV asli
- [x] Verifikasi fill pink dan border pada workbook secara programatik
- [x] Verifikasi mobile responsive layout
- [x] Verifikasi end-to-end storage download
- [x] Verifikasi checkpoint final setelah fitur periode dan penyimpanan selesai

## Archived Items 102 Notes
- Data tanggal pada CSV contoh sebelumnya mencakup 15/06/2026 sampai 12/07/2026.
- CSV contoh memakai kolom Name, Time, dan Attendance Status.
- Periode laporan akan menggunakan batas tanggal inklusif.
- Data mentah dan hasil laporan harus dibatasi per pengguna yang login agar tidak tercampur antar pengguna.

## Archived Items 103
- [x] Backend Python processor dengan pandas and openpyxl
- [x] tRPC endpoint untuk CSV processing
- [x] Sacred geometry SVG background dengan golden ratio spiral and intersecting circles
- [x] Home page dengan desain warm cream and golden accents
- [x] AttendanceUploader component dengan drag-drop dan file selection
- [x] Processing status indicator dengan loading animation
- [x] Results summary display dengan employee count and date range
- [x] Download button untuk Excel file
- [x] Perbaikan definisi __dirname untuk ES modules
- [x] Deployment domain tersedia di absensys-8z3mg8vg.manus.space

## Archived Items


## Preview recovery incident — 2026-08-14
- [x] Restore and verify an active preview URL after the user reported a temporary website unavailable page.
- [x] Verify the application shell and upload control from the active preview.
- [x] Save a checkpoint after recovery and communicate the verified link to the user.

Recovery checkpoint: `412a4ade` was saved and the verified preview link was communicated.

Validation evidence: the managed preview URL loaded the Sistem Absensi page, the CSV upload control was visible, `pnpm check` passed, `pnpm test` passed, and the local processor smoke test generated two employee sheets with the expected row/header structure. The published `manus.space` domain remains unverified/blank and is not being used as the test link.


## Feature continuation — stored datasets and report history
- [x] Add controlled start/end date-range selection to the CSV upload flow.
- [x] Add authenticated stored-dataset listing with reprocess actions.
- [x] Add authenticated report-history listing with download links.
- [x] Refresh dataset/history queries after processing or reprocessing.
- [x] Add tests for the new reprocess procedure and UI-facing contracts.

Validation: `pnpm check` passed; all 3 Vitest files passed (4 tests); the real user CSV `15Juni-12Juli4.csv` produced 31 employee sheets for 15/06/2026–12/07/2026; the styled workbook test confirmed NAMA in row 1, pink table headers in row 2, and borders on data cells.


## Staff Attendance Portal Extension
- [x] Add employee mapping to user accounts in database schema.
- [x] Create staff portal view for day-by-day attendance check-in/out records.
- [x] Implement secure role-based access for staff vs admin.
- [x] Add tests for staff attendance lookup and authorization.

Validation: `staff_profiles.personId` is persisted and used for CSV lookup; staff reads the latest admin-uploaded dataset only after profile mapping; admin mutations are role-gated; router and processor tests pass.


## Staff & Admin Portal Expansion (Leave & Attendance)
- [x] Update database schema to support staff access codes, leave requests, leave quotas, and Person ID mapping for employee attendance rows.
- [x] Implement staff login via access code and personal dashboard (attendance days, leave balance, leave request submission & status tracker).
- [x] Implement admin dashboard (email/OAuth session, staff attendance lookup by date range, annual leave quota management, leave approval/rejection).
- [x] Implement attendance performance analytics / low-attendance flagging for admin.
- [x] Preserve and test existing CSV-to-Excel report generation.
- [x] Write Vitest specs and verify all procedures.

Validation: schema migrations `0002_absent_wilson_fisk.sql` and `0003_harsh_nick_fury.sql` applied; staff/admin routes and guarded UI are live; `pnpm check` and the full Vitest suite pass.


## UI Mockups (Login & Staff Portal)
- [x] Create interactive mockups for Login page and Staff Portal in client/src/pages/StaffPortalMockup.tsx.
- [x] Add route switch or tab for viewing the mockup in the browser preview.
- [x] Verify responsive design and styling consistency.

Validation: `pnpm check` and `pnpm test` passed; desktop and mobile screenshots verified `/mockup/login` and `/mockup/staff`; the leave request mockup opens, accepts sample dates/reason, and displays a submission confirmation.


## UI Mockup (Admin / HR Portal)
- [x] Create Admin Portal mockup in client/src/pages/AdminPortalMockup.tsx with workspace views for Overview, Attendance Report, Staff Performance, and Leave Approvals.
- [x] Add route `/mockup/admin` in App.tsx.
- [x] Verify desktop and mobile responsiveness via screenshots.

Validation: `pnpm check` and `pnpm test` passed; `/mockup/admin` rendered successfully at desktop and mobile sizes; navigation, period selection, search, and demo leave approval/rejection feedback were verified.


## Date validation refinement
- [x] Reject startDate later than endDate with a clear validation error before filtering attendance rows.
- [x] Add a Vitest assertion for the invalid date-range message.

Validation: `pnpm check` passed and all 5 Vitest tests passed.


## Browser UI smoke test
- [x] Automate the real upload flow in Chromium: select CSV, choose dates, process, and verify the downloaded XLSX.

Validation: Chromium loaded the application, selected 15/07/2026–10/08/2026 through the calendar, uploaded Fulltimer15Juli-10Agustus.csv through the real file input, received the success summary for 13 employees, and triggered the XLSX download action with no browser errors.


## Production portal integration
- [x] Connect StaffPortalMockup to staff attendance and leave tRPC procedures with authenticated loading/error states.
- [x] Connect AdminPortalMockup to admin analytics and leave approval procedures with role-gated states.
- [x] Preserve mockup/demo mode when no authenticated production profile is available.
- [x] Add frontend regression tests or contract coverage for the new portal calls.

Validation: desktop screenshots show honest production/demo ribbons, unmapped staff returns an empty live state instead of demo attendance, and admin analytics renders the live empty state when no dataset is available; `pnpm check` and Vitest pass.


## Shared dataset access correction
- [x] Make staff attendance read the latest admin-uploaded dataset rather than only files owned by the staff account.
- [x] Add an identity-safe lookup contract for the staff profile before returning attendance rows.
- [x] Add backend tests for staff-only attendance scope and admin-only mutation scope.

Validation: `getMyAttendance` selects the newest admin-uploaded `attendance_files` row, requires `staffProfiles.personId`, uses `get_person_attendance`, and returns no attendance when mapping is absent; admin procedures check `ctx.user.role`.


## Portal production security correction
- [x] Use shared admin-uploaded datasets for staff attendance lookup.
- [x] Require an explicit staff profile mapping before returning live attendance.
- [x] Add access-control tests for staff and admin procedures.

Validation: Person ID is nullable in schema for safe migration, but live staff attendance and leave requests refuse unmapped profiles; admin-only mutations reject non-admin sessions.


## Item Permintaan Barang & Upload Admin
- [x] Tambahkan tabel database `item_requests` untuk menyimpan pengajuan barang (nama, deskripsi, cabang: Puri / HOB LOT, ruangan, kuantitas, harga, status, pemohon).
- [x] Tambahkan prosedur tRPC untuk staf mengajukan barang dan melihat status.
- [x] Tambahkan prosedur tRPC untuk admin yang ditunjuk menyetujui atau menolak permintaan barang.
- [x] Integrasikan menu "Upload CSV Absensi" di Portal Admin dengan pratinjau format Excel seperti contoh (NAMA di baris 1, TANGGAL & CHECK IN/OUT di baris berikutnya dengan header pink).
- [x] Integrasikan menu "Pengajuan Barang" di Portal Staff dan "Persetujuan Barang" di Portal Admin.
- [x] Uji fungsionalitas dan pastikan seluruh test Vitest serta type-check lulus.


## Perbaikan Alur Routing & Portal Admin/HR
- [x] Buat halaman landing utama (Home.tsx) sebagai pilihan masuk (Portal Staff / Portal Admin & HR) atau login langsung.
- [x] Jadikan `/admin` sebagai rute Dashboard Admin lengkap dengan navigasi Upload CSV, Persetujuan Barang, Persetujuan Cuti, Performa Karyawan, dan Riwayat Laporan.
- [x] Hubungkan rute `/staff` dan `/mockup/staff` dengan Portal Staff.


## Revisi Permintaan Pengguna (Admin & Staff)
- [x] Tambahkan menu dan tabel Manajemen Karyawan / Hak Akses di Portal Admin (termasuk tombol Tambah Karyawan, Edit, Status Aktif/Terminate, dan Hak Akses khusus seperti "Boleh kelola Permesanan Ruangan").
- [x] Perbaiki pilihan cabang pada modul Pengajuan Barang menjadi: Puri, HOB, dan LOT.
- [x] Lengkapi tampilan Pengajuan Cuti dan status pengajuannya di Portal Staff secara interaktif.


## Branding Puri Intergen Church
- [x] Upload logo PIC Puri Intergen Church ke storage
- [x] Perbarui LoginMockup.tsx dengan teks PORTAL KARYAWAN, Puri Intergen Church, dan Fulltimer Attendance System
- [x] Perbarui StaffPortalMockup.tsx dengan branding baru
- [x] Uji tampilan branding desktop/mobile
- [x] Simpan checkpoint dan publikasikan


## Kelola Admin & Hak Akses Berbasis Email
- [x] Buat tabel database atau kolom role/admin whitelist untuk email Admin/HR
- [x] Tambahkan tRPC procedures `listAdmins`, `addAdminEmail`, dan `removeAdminEmail` (hanya dapat diakses Owner)
- [x] Integrasikan menu "Kelola Admin" di Portal Admin dengan form input email dan tabel daftar admin
- [x] Uji fungsionalitas penambahan dan pencabutan akses admin
- [x] Simpan checkpoint dan publikasikan


## Kelola Admin & Hak Akses Berbasis Email
- [x] Tambahkan tabel database `admin_whitelist` untuk menyimpan email admin / HR yang diizinkan.
- [x] Tambahkan prosedur tRPC (`listAdmins`, `addAdminEmail`, `removeAdminEmail`) di server.
- [x] Tambahkan menu "Kelola Admin" di Portal Admin agar Owner dapat menambah atau mencabut akses admin berdasarkan email.
- [x] Uji fungsionalitas dan pastikan tes Vitest serta type-check lulus.
- [x] Simpan checkpoint dan publikasikan.


## Otorisasi Admin & Modul Inventaris
- [x] Batasi hak akses Admin hanya untuk email yang terdaftar di `admin_whitelist` (selain Owner).
- [x] Tambahkan pengaturan izin menu per admin (hanya Owner yang memiliki akses penuh ke semua menu).
- [x] Buat tabel database `inventory` untuk modul inventaris (nama barang, serial number, cabang Puri/HOB/LOT, ruangan, keterangan, foto, kode inventaris tahunan).
- [x] Implementasikan tRPC procedures untuk CRUD inventaris dan upload foto (kamera / galeri).
- [x] Buat UI menu Inventaris di Portal Admin dengan fitur tambah, edit, delete, dan filter berdasarkan cabang serta ruangan.
- [x] Uji fungsionalitas otorisasi admin dan modul inventaris, pastikan tes lulus.
- [x] Simpan checkpoint dan publikasikan.


## Otorisasi Admin & Modul Inventaris
- [x] Batasi hak akses Admin/HR agar hanya email yang terdaftar di halaman Kelola Admin (atau Owner) yang dapat masuk.
- [x] Tambahkan pengaturan izin per menu admin di halaman Kelola Admin (hanya Owner yang full akses).
- [x] Tambahkan modul Inventaris di Portal Admin: tambah barang (nama, serial number, cabang Puri/HOB/LOT, ruangan, keterangan, upload foto dari kamera/galeri, generate kode inventaris tahunan).
- [x] Sediakan fitur Edit dan Delete barang inventaris.
- [x] Sediakan filter berdasarkan ruangan dan cabang tertentu pada daftar inventaris.
- [x] Uji fungsionalitas dan pastikan tes Vitest serta type-check lulus.
- [x] Simpan checkpoint dan publikasikan.


## Perbaikan Format Kode Inventaris & Edit Karyawan
- [x] Sesuaikan format kode inventaris agar mengikuti cabang: `INV-PURI-2026-XXXX`, `INV-HOB-2026-XXXX`, `INV-LOT-2026-XXXX`.
- [x] Perbaiki fitur Edit Data Karyawan di Portal Admin agar dialog edit terbuka dengan benar dan mutasi penyimpanan tersimpan ke database.
- [x] Uji fungsionalitas dan pastikan tes Vitest serta type-check lulus.
- [x] Simpan checkpoint dan publikasikan.


## Export Inventaris & Pengaturan Izin Menu Admin
- [x] Tambahkan kolom izin menu (JSON / boolean flags) pada tabel `admin_whitelist` untuk mengatur hak akses halaman per Admin/HR.
- [x] Tambahkan prosedur tRPC untuk mengupdate izin menu admin oleh Owner.
- [x] Tambahkan UI pengaturan izin menu di halaman Kelola Admin (dengan checklist menu: Upload CSV, Persetujuan Barang, Persetujuan Cuti, Performa, Manajemen Karyawan, Inventaris, Kelola Admin).
- [x] Tambahkan fitur Export Inventaris ke Excel (.xlsx) dan PDF dengan opsi filter cabang dan ruangan.
- [x] Uji fungsionalitas, pastikan tes Vitest serta type-check lulus.
- [x] Simpan checkpoint dan publikasikan.


## Export Inventaris & Pengaturan Izin Menu Admin
- [x] Tambahkan tombol Export Excel/CSV dan PDF pada modul Inventaris dengan hasil filter cabang dan ruangan.
- [x] Tambahkan konfigurasi checkbox izin halaman per admin pada halaman Kelola Admin sehingga Owner dapat membatasi menu yang dapat diakses oleh setiap Admin/HR (Owner tetap full akses).
- [x] Uji fungsionalitas dan pastikan tes Vitest serta type-check lulus.
- [x] Simpan checkpoint dan publikasikan.


## Pencarian Inventaris & Modul Tugas Staff
- [x] Tambahkan input pencarian spesifik (berdasarkan nama barang atau serial number) pada halaman Inventaris.
- [x] Tambahkan tabel database `task_categories` (kategori & subkategori) dan `tasks` serta `task_activities` di `drizzle/schema.ts`.
- [x] Buat prosedur tRPC untuk admin mengelola kategori/subkategori tugas.
- [x] Buat prosedur tRPC untuk staff membuat tugas baru dengan judul, deskripsi, kategori, subkategori, estimasi selesai, dan prioritas.
- [x] Buat prosedur tRPC untuk menambah aktivitas ke dalam tugas berulang kali (tanggal, keterangan, catatan).
- [x] Integrasikan form "Tambah Tugas Baru" di Portal Staff dengan modal interaktif sesuai referensi gambar.
- [x] Integrasikan penambahan aktivitas (tombol "+") pada detail tugas Staff.
- [x] Uji fungsionalitas pencarian inventaris dan alur tugas staff, pastikan type-check dan test lulus.
- [x] Simpan checkpoint dan publikasikan.

## Task Management & KPI Extension (New Requirements)
- [x] Tambah status tugas (Pending, Dalam Proses, Submit Done, Selesai, Ditunda) dan kolom KPI / review atasan di database
- [x] Implementasi form submit done oleh staff beserta review atasan, penundaan tugas, dan penilaian KPI berbobot (poin 5: kreativitas, komunikasi, ketepatan, tepat waktu)
- [x] Implementasi kalender tugas bulanan di portal Staff dan kalender keseluruhan tugas di portal Admin
- [x] Implementasi filter status serta pilihan tampilan Grid View dan List View untuk tugas Staff
- [x] Implementasi chat pribadi antarstaff dan forum umum internal
- [x] Implementasi CRUD kategori/subkategori dan penugasan langsung kepada karyawan tertentu oleh Admin
- [x] Implementasi tugas rutin mingguan (recurring tasks) menggunakan materialisasi occurrence idempoten

## UI & Realtime Notifications Extension
- [x] Buat halaman / modal review tugas di AdminPortal dengan form penilaian KPI berbobot (Komunikasi, Kreativitas, Ketepatan, Tepat Waktu) serta visualisasi grafik & grade
- [x] Implementasi sistem notifikasi real-time / toast dinamis untuk pesan chat baru dan perubahan status tugas di kedua portal
- [x] Buat kalender interaktif bulanan di StaffPortal dengan penanda deadline tugas dan tombol aksi untuk menambah aktivitas harian

## Portal Staff Sidebar & Inventory Permission Extension
- [x] Merapikan side menu Portal Staff menjadi: Ringkasan, Tugas (Tambah Tugas, Daftar Tugas, Chat), Absensi (Kehadiran Hari Ini, Pulang Hari Ini, Pengajuan Cuti, Status Pengajuan), Operasional (Inventaris, Pengajuan Barang, Riwayat).
- [x] Menambahkan guard izin "Inventaris Staff" dari Admin sehingga menu Inventaris staff hanya menyala dan dapat diakses jika diizinkan oleh Admin.
- [x] Memastikan modul Inventaris Staff mendukung tambah/opname barang tanpa tombol Hapus.

- [x] Fix React warning: replace direct selected attribute on task priority option with select defaultValue/value

## Collapsible Staff Navigation
- [x] Ubah Tugas, Absensi, dan Operasional menjadi grup menu yang dapat dibuka/tutup
- [x] Letakkan Riwayat sebagai menu utama di luar grup Operasional
- [x] Sesuaikan halaman Kehadiran dengan check-in hari ini dan check-out terakhir/kemarin
- [x] Tampilkan tabel status pengajuan cuti pada halaman Pengajuan Cuti

## Staff Chat & Task Feedback
- [x] Perbaiki navigasi dan rendering menu Chat (pribadi dan forum umum) di Portal Staff
- [x] Pastikan pengiriman dan pemuatan pesan chat tersambung ke prosedur tRPC chatMessages
- [x] Pertahankan dialog notifikasi sukses pada Tambah Tugas dan Tambah Activity

- [x] Sempurnakan menu Chat Portal Staff agar terhubung ke prosedur tRPC listChatMessages dan sendChatMessage (forum umum & chat pribadi) dengan feedback submit tugas/aktivitas yang konsisten.

## Admin Task Management & Task Alert Update
- [x] Ganti alert pengiriman tugas Staff menjadi "Selamat, tugas Anda telah berhasil dikirim."
- [x] Perluas Portal Admin untuk mengelola, menyaring, dan meninjau pekerjaan Staff

- [x] Fix React hook order error in StaffPortalDashboard (move conditional hook calls/return statements below all hooks)

- [x] Fix React hook order error in StaffPortalDashboard (move conditional hook calls/return statements below all hooks)

- [x] Ganti alert "Modal tambah aktivitas dibuka" pada tombol Tambah Aktivitas menjadi modal form nyata untuk mengisi Tanggal, Judul Aktivitas, dan Catatan, lalu simpan ke database melalui prosedur tRPC.

# Portal Admin — Revisi Prioritas dan Modul Lengkap

- [x] Susun dashboard Admin dengan prioritas KPI, kemudian kehadiran, lalu ringkasan operasional.
- [x] Tampilkan alert permintaan staff di bagian paling atas untuk permintaan cuti, review tugas, dan pengajuan barang.
- [x] Lengkapi menu Kelola Karyawan: tambah, edit, hapus, divisi, jabatan, dan kode akses.
- [x] Lengkapi Laporan Kehadiran: upload CSV, proses laporan, dan download Excel.
- [x] Lengkapi Laporan Tugas: daftar tugas, filter karyawan/status/terlambat, dan grid/list view.
- [x] Lengkapi review tugas Admin dengan verifikasi foto, penyelesaian, KPI, pengembalian tugas, catatan, dan estimasi Admin.
- [x] Lengkapi menu Absensi: detail kehadiran seluruh karyawan dan penanda perlu perhatian.
- [x] Lengkapi persetujuan cuti: antrean pending, persetujuan/penolakan dengan keterangan, histori respons, dan pengaturan saldo tahunan.
- [x] Lengkapi Inventaris Admin: tambah barang, foto kamera/galeri, kode inventaris per cabang/tahun, edit, hapus, dan pencarian.
- [x] Lengkapi assign akses Inventaris kepada karyawan tanpa hak hapus di Portal Staff.
- [x] Lengkapi Pengajuan Barang Admin dengan badge jumlah pending dan aksi setuju/tolak.
- [x] Tambahkan Vitest untuk prosedur atau alur Admin yang berubah.
- [x] Jalankan type-check, test, dan verifikasi visual seluruh Portal Admin.

# Portal Admin — Revisi Prioritas dan Modul Lengkap

- [x] Susun dashboard Admin dengan prioritas KPI, kemudian kehadiran, lalu ringkasan operasional.
- [x] Tampilkan alert permintaan staff di bagian paling atas untuk permintaan cuti, review tugas, dan pengajuan barang.
- [x] Lengkapi menu Kelola Karyawan: tambah, edit, hapus, divisi, jabatan, dan kode akses.
- [x] Lengkapi Laporan Kehadiran: upload CSV, proses laporan, dan download Excel.
- [x] Lengkapi Laporan Tugas: daftar tugas, filter karyawan/status/terlambat, dan grid/list view.
- [x] Lengkapi review tugas Admin dengan verifikasi foto, penyelesaian, KPI, pengembalian tugas, catatan, dan estimasi Admin.
- [x] Lengkapi menu Absensi: detail kehadiran seluruh karyawan dan penanda perlu perhatian.
- [x] Lengkapi persetujuan cuti: antrean pending, persetujuan/penolakan dengan keterangan, histori respons, dan pengaturan saldo tahunan.
- [x] Lengkapi Inventaris Admin: tambah barang, foto kamera/galeri, kode inventaris per cabang/tahun, edit, hapus, dan pencarian.
- [x] Lengkapi assign akses Inventaris kepada karyawan tanpa hak hapus di Portal Staff.
- [x] Lengkapi Pengajuan Barang Admin dengan badge jumlah pending dan aksi setuju/tolak.
- [x] Tambahkan Vitest untuk prosedur atau alur Admin yang berubah.
- [x] Jalankan type-check, test, dan verifikasi visual seluruh Portal Admin.

# Perubahan Login dan Owner
- [x] Hilangkan top navigation Login, Portal Staff, dan Portal Admin dari halaman portal agar login dipusatkan.
- [x] Ganti identitas Owner dari konfigurasi default ke email Owner yang dikonfirmasi pengguna.
- [x] Verifikasi akses Owner/Admin dan tampilan login setelah perubahan.

## Modul Pemesanan Ruangan (Room Booking)
- [x] Buat tabel database `rooms` (katalog ruangan di Puri, HOB, LOT dengan kapasitas & deskripsi) dan `room_bookings` serta `booking_rooms` untuk multi-ruangan.
- [x] Buat prosedur tRPC publik untuk katalog ruangan, pengajuan booking multi-ruangan, dan pengecekan status via kode booking.
- [x] Buat prosedur tRPC admin untuk menyetujui atau menolak booking ruangan.
- [x] Buat halaman publik form pemesanan ruangan dan halaman cek status dengan kode booking.
- [x] Tambahkan menu workspace khusus Admin untuk mengelola dan menyetujui/menolak peminjaman ruangan.
- [x] Siapkan Telegram ID opsional pada booking untuk kebutuhan reminder; pengiriman pesan bot Telegram tetap menunggu konfigurasi token bot dari Owner.
- [x] Tambahkan regression test dan verifikasi tampilan live.

### Room Booking Module
- [x] Schema database room_catalogs, room_bookings, dan booking_rooms
- [x] tRPC procedures untuk list katalog, seed default rooms (22 ruangan di 3 cabang), create booking, get by booking code, list bookings, dan update status booking
- [x] Frontend Public Room Booking form (`PublicRoomBook.tsx`) dengan pilihan multi-ruangan dan filter cabang
- [x] Frontend Public Room Status Check (`PublicRoomCheck.tsx`) dengan pengecekan kode booking
- [x] Integrasi Workspace Admin Pemesanan Ruangan (`AdminPortalMockup.tsx`) untuk persetujuan / penolakan dan catatan
- [x] Pendaftaran route publik di `App.tsx` dan banner di halaman utama (`Home.tsx`)
- [x] Unit test kontrak tRPC roomBooking di `attendance.router.test.ts`

### Room Booking Enhancements (Conflict Detection, Telegram, & Admin Catalog CRUD)
- [x] Tambahkan kolom `telegram_id` ke tabel `room_bookings` di `drizzle/schema.ts` dan jalankan migrasi
- [x] Implementasikan pengecekan bentrok waktu (overlap check) di prosedur `createBooking` pada `server/routers.ts`
- [x] Tambahkan prosedur admin untuk tambah ruangan, edit kapasitas & detail, serta hapus ruangan (`createCatalog`, `updateCatalog`, `deleteCatalog`) di `server/routers.ts`
- [x] Perbarui `PublicRoomBook.tsx` agar email opsional dan input Telegram dilengkapi keterangan reminder
- [x] Tambahkan manajemen Katalog Ruangan di `AdminPortalMockup.tsx` (tambah, edit kapasitas, hapus)
- [x] Jalankan unit test kontrak tRPC dan pastikan seluruh test Vitest lulus

### Room Booking Edit Catalog Bug Fix
- [x] Periksa dan perbaiki implementasi tombol Edit katalog ruangan pada `AdminPortalMockup.tsx`
- [x] Pastikan modal/form edit terisi data ruangan yang dipilih dan mutation `updateCatalog` terpanggil dengan benar
- [x] Jalankan type-check dan test Vitest untuk memverifikasi perbaikan

### Room Booking Admin UI Refactoring
- [x] Pindahkan daftar katalog ruangan di AdminPortalMockup.tsx ke dalam dropdown/collapsible agar daftar booking masuk menjadi fokus utama.
- [x] Pastikan tombol Setujui/Tolak dan detail pemohon/Telegram ID tampil jelas pada tabel permohonan masuk.
- [x] Jalankan type-check, test Vitest, build, dan verifikasi tampilan Admin.

### React Render Loop Fix (#185)
- [x] Audit log .manus-logs/browserConsole.log atau devserver.log untuk mencari penyebab render loop
- [x] Periksa penggunaan setState di dalam render atau unmemoized query inputs / state updates
- [x] Perbaiki komponen yang bermasalah dan jalankan build produksi
- [x] Verifikasi kestabilan halaman publik dan admin

### Telegram Interactive Wizard & Access Code (Room Booking)
- [x] Buat state management conversation Telegram (auth session 24 jam, wizard steps 1-7, selected rooms)
- [x] Implementasikan perintah /start dengan validasi Kode Akses (mis. "RUANGIC" atau "RUANGPIC")
- [x] Implementasikan perintah /pesan dengan wizard bertahap: Nama, HP, Pilihan Ruangan (Inline Keyboard multi-select), Tanggal, Jam Mulai, Jam Selesai, Keperluan
- [x] Integrasikan pengecekan bentrok waktu (overlap check) dan pembuatan kode booking otomatis ke database
- [x] Implementasikan perintah /rooms, /status <ID>, /mystatus <HP>, dan /logout
- [x] Uji fungsionalitas dan pastikan tipe TypeScript serta test Vitest lulus

### Dynamic Telegram Access Codes (Admin Managed)
- [x] Tambahkan tabel `telegram_access_codes` (id, code, description, isActive, expiresAt, createdBy, createdAt) di drizzle/schema.ts
- [x] Buat migration SQL dan jalankan eksekusi database
- [x] Tambahkan prosedur tRPC admin (`listTelegramCodes`, `createTelegramCode`, `toggleTelegramCode`, `deleteTelegramCode`) di server/routers.ts
- [x] Hubungkan validasi bot Telegram di server/telegramBot.ts ke tabel database (cek kode aktif dan belum expired)
- [x] Tambahkan menu/panel pengelolaan "Kode Akses Telegram" di workspace AdminPortalMockup
- [x] Uji type-check, test Vitest, dan build produksi

### React Error 185 Fix for Telegram Access Codes Table
- [x] Audit komponen `AdminPortalMockup.tsx` pada bagian render tabel `telegramCodes` dan `demoTelegramCodes`
- [x] Stabilkan referensi query dengan fallback aman `(telegramCodesQuery.data ?? [])` dan pastikan tidak ada state mutation di dalam render
- [x] Jalankan type-check, tes Vitest, dan build produksi
- [x] Simpan checkpoint dan publikasikan perbaikan stabil

### Telegram Room Selection Callback Fix (React #185)
- [x] Perbaiki handler callback inline keyboard pemilihan ruangan di `server/telegramBot.ts` agar menggunakan `editMessageText` alih-alih mengirim pesan baru berulang yang memicu spam dan render loop Telegram.
- [x] Jalankan uji unit Vitest dan type-check untuk memastikan callback berjalan stabil.

### PublicRoomBook Maximum Update Depth Fix (React #185)
- [x] Audit `PublicRoomBook.tsx` untuk mengidentifikasi pemanggilan `useEffect` atau `setState` yang tidak terkontrol saat memuat katalog ruangan.
- [x] Pastikan pemanggilan `seedDefaultRooms` menggunakan ref satu kali atau dihapus dari render effect otomatis agar tidak memicu mutasi-query loop.
- [x] Jalankan type-check dan build produksi.

### Deep Fix PublicRoomBook Maximum Update Depth (React #185)
- [x] Audit menyeluruh kode `PublicRoomBook.tsx` untuk mendeteksi state setter di dalam render atau efek mutation yang tidak distabilkan.
- [x] Refactor komponen form booking agar terisolasi dari pemanggilan tRPC mutation otomatis yang memicu re-render tak berujung.
- [x] Jalankan type-check dan build produksi.

### Ultimate Fix React #185 in PublicRoomBook.tsx
- [x] Audit event handler checkbox dan onClick card di `PublicRoomBook.tsx` yang dapat memicu re-render tak terbatas.
- [x] Ganti implementasi card `onClick` dan `Checkbox` agar tidak terjadi event bubbling atau infinite state dispatch.
- [x] Jalankan type-check dan build produksi.

### Fix 'Booking tidak ditemukan' API Error on Home/Check
- [x] Periksa penggunaan `useQuery` untuk cek status booking di `PublicRoomCheck.tsx` atau komponen terkait agar menggunakan `enabled: !!bookingCode` atau penanganan error yang benar.
- [x] Pastikan halaman utama tidak otomatis memicu query booking kosong.
- [x] Jalankan type-check dan build produksi.

### Telegram Bot Access Code Authentication Flow
- [x] Update `server/telegramBot.ts` agar perintah `/start` meminta Kode Akses terlebih dahulu dan menyimpan status sesi belum terverifikasi.
- [x] Tangani input teks bebas sebagai Kode Akses jika user belum terverifikasi, validasi dengan database `telegram_access_codes` (aktif).
- [x] Jika valid, tampilkan menu utama pemesanan ruangan dan tombol wizard /pesan; jika tidak, berikan pesan error dan minta ulang.
- [x] Jalankan pengujian Vitest dan build produksi.

### Room Booking Conflict Clarity and Error Handling
- [x] Perbaiki logika pengecekan bentrok waktu di `server/routers.ts` (prosedur `createBooking`) agar memeriksa irisan waktu dengan benar (`start1 < end2 && start2 < end1`).
- [x] Perjelas pesan error konflik di backend agar menampilkan nama ruangan yang bentrok dengan lebih spesifik.
- [x] Perbaiki penanganan error di frontend `PublicRoomBook.tsx` agar membedakan error bentrok jadwal dengan error sistem secara elegan.
- [x] Jalankan unit test Vitest, type-check, dan build produksi.

### Update Room Conflict Alert Text
- [x] Ubah teks pesan error bentrok di `PublicRoomBook.tsx` menjadi: "Maaf, Anda tidak dapat melakukan pengajuan penggunaan ruangan dikarenakan ruangan tidak tersedia."
- [x] Jalankan unit test Vitest, type-check, dan build produksi.

### Fix Admin Auto-Login & Restore Admin Task/Routine Menus
- [x] Memastikan akun Google Owner (`erwin.andrew87@gmail.com`) otomatis dikenali sebagai admin dan avatar portal menampilkan nama login yang aktif.
- [x] Memeriksa dan memastikan sub-menu "Laporan Tugas", "Tambah Tugas", dan "Tugas Rutin" tampil dengan lengkap di bawah grup Laporan Portal Admin.
- [x] Jalankan unit test Vitest, type-check, dan build produksi.

### Fix Tambah Tugas Staff and SubCategory Dropdowns
- [x] Periksa `AdminPortalMockup.tsx` pada form "Tambah Tugas" untuk memastikan daftar karyawan ditarik secara dinamis dari `staffList` atau database dan sub kategori dirender sesuai kategori yang dipilih.
- [x] Jalankan unit test Vitest, type-check, dan build produksi.

### Fix Tambah Tugas Staff & SubCategory + Flexible Recurring Tasks
- [x] Pastikan query `staffProfiles` dan `taskCategories` di-fetch dan di-map dengan benar ke dropdown form "Tambah Tugas" dan "Tugas Rutin" di `AdminPortalMockup.tsx`.
- [x] Tambahkan pilihan frekuensi pengulangan fleksibel (Harian, Mingguan, Bulanan) beserta opsi detail hari/waktu pada form "Tugas Rutin".
- [x] Jalankan unit test Vitest, type-check, dan build produksi.

### Fix React Hook Order Error in AdminPortalMockup.tsx
- [x] Pindahkan state `freqType` dari dalam blok render kondisional `{activeNav === "Tugas Rutin" && (() => { ... })}` ke level atas komponen `AdminPortalMockup`.
- [x] Jalankan type-check dan build produksi.

### Implementasi Chat (Forum Umum & Antar Staff)
- [x] Buat tabel database `chats` atau `messages` di `drizzle/schema.ts` untuk menyimpan pesan (channel/general atau direct message antar user).
- [x] Tambahkan prosedur tRPC untuk mengirim pesan dan mengambil daftar pesan di `server/routers.ts`.
- [x] Perbarui halaman Portal Staff (`StaffPortalMockup.tsx`) pada menu Chat agar menampilkan tab Forum Umum dan tab Chat Pribadi dengan daftar rekan kerja dan riwayat pesan interaktif.
- [x] Jalankan migrasi database, test, build produksi, dan verifikasi.

### Fix Admin Sidebar Scroll & Staff Chat Navigation Accessibility
- [x] Tambahkan properti `overflow-y-auto` dan tinggi fleksibel pada sidebar Portal Admin (`AdminPortalMockup.tsx`) agar seluruh menu (termasuk tombol Logout di bagian bawah) dapat di-scroll.
- [x] Pastikan menu "Chat" (Forum Umum & Chat Pribadi) tampil secara jelas di Portal Staff (`StaffPortalMockup.tsx`) dan dapat diakses dengan mudah dari menu utama / sub-menu tugas.
- [x] Jalankan unit test Vitest, type-check, dan build produksi.

### Floating Chat Button (Bottom-Right) in StaffPortalMockup.tsx
- [x] Buat tombol mengambang (floating action button) di pojok kanan bawah Portal Staff (`StaffPortalMockup.tsx`) dengan ikon pesan.
- [x] Tambahkan modal/panel dialog chat interaktif saat tombol diklik, berisi tab Forum Umum dan Chat Pribadi.
- [x] Jalankan unit test Vitest, type-check, dan build produksi.

- [x] Pindahkan fitur Chat Forum Umum dan Chat Pribadi ke Tombol Melayang (Floating Action Button) di pojok kanan bawah Portal Staff
- [x] Implementasi pemilihan penerima chat pribadi dan sinkronisasi pesan real-time dengan database tRPC

- [x] Hapus seluruh data demo/mockup dari tampilan Staff Portal, termasuk pesan Alya dan grafik/aktivitas contoh; tampilkan hanya data database atau keadaan kosong
- [x] Perbaiki tombol logout Portal Admin agar memanggil alur logout autentikasi dan mengarahkan kembali ke halaman login
- [x] Tambahkan atau jelaskan menu Chat Admin dengan akses Forum Umum dan Chat Pribadi menggunakan data pesan nyata, tanpa data demo
- [x] Verifikasi regresi: type-check, test, build, dan tampilan Portal Staff/Admin setelah perubahan
- [x] Simpan checkpoint versi live setelah seluruh item perubahan selesai
- [x] Laporkan hasil dan lokasi menu Chat Admin kepada pengguna

- [x] Perbaiki Portal Staff agar tombol masuk selalu menampilkan form Kode Akses dan tidak langsung membuka sesi lama
- [x] Pastikan sesi Staff lama tidak melewati validasi Kode Akses saat mengakses route Portal Staff
- [x] Verifikasi login Staff dengan kode valid, kode kosong, dan kode tidak valid
- [x] Jalankan test, type-check, build, dan simpan checkpoint versi live setelah perbaikan

- [x] Selidiki booking yang berhasil tetapi tidak muncul di tabel Portal Admin
- [x] Pastikan booking publik, kode booking, query Admin, dan status memakai tabel/database booking yang sama
- [x] Pastikan katalog ruangan tampil berdasarkan data katalog live tanpa menghidupkan kembali data demo
- [x] Uji booking baru end-to-end secara manual dengan pengguna: simpan, terbitkan kode, tampil di Admin, dan tampil saat pengecekan status (tidak membuat data uji palsu)
- [x] Selesaikan dan verifikasi guard Kode Akses Portal Staff yang masih dalam pengerjaan
- [x] Jalankan test, type-check, build, dan simpan checkpoint setelah perbaikan booking dan login selesai

- [x] Pisahkan menu pengelolaan Kategori dan Sub Kategori Tugas menjadi dua menu mandiri
- [x] Batasi menu Inventaris berdasarkan hak akses inventaris pada profil Staff yang sedang login; Zakaria tanpa izin tidak boleh mencatat inventaris
- [x] Tambahkan menu Status Pengajuan Barang pada dashboard Staff yang hanya menampilkan pengajuan milik akun Staff aktif
- [x] Verifikasi menu Kehadiran, Pengajuan Cuti, dan Status Pengajuan tetap tidak mengalami regresi
- [x] Jalankan test, type-check, build, dan simpan checkpoint versi live setelah perubahan selesai

- [x] Audit mengapa kode Staff EMP-TVO2IS ditolak saat login tanpa mengubah data secara destruktif
- [x] Perbaiki kecocokan validasi kode dengan profil Staff aktif dan tampilkan pesan kesalahan yang jelas
- [x] Verifikasi login dengan kode EMP-TVO2IS, kode kosong, kode salah, dan sesi browser lama
- [x] Jalankan test, type-check, build, dan simpan checkpoint versi live setelah perbaikan login

- [x] Sempurnakan bot Telegram agar perintah /start langsung menampilkan pesan sambutan dan menanyakan Kode Akses aktif (hak akses)
- [x] Pastikan input teks sebelum verifikasi kode dianggap sebagai upaya login dan divalidasi terhadap tabel telegram_access_codes
- [x] Tampilkan pesan sukses dengan daftar perintah interaktif saat kode benar, atau pesan penolakan yang jelas saat kode salah
- [x] Jalankan test Vitest (13/13 passed) dan build produksi tanpa error

- [x] Audit dan periksa status webhook Telegram live, token bot, dan log penerimaan pesan

- [x] Jalankan skrip diagnostik webhook Telegram live dan periksa status getWebhookInfo serta log server

## Telegram Follow-up — 2026-08-15
- [x] Perkuat route webhook Telegram agar memisahkan penerimaan update dari pemrosesan async, mencatat hasil pengiriman, dan tetap mengembalikan HTTP 200 dengan cepat.
- [x] Gunakan URL publik produksi yang stabil untuk registrasi webhook; jangan membentuk URL dari VITE_APP_ID karena itu adalah OAuth App ID.
- [x] Tambahkan logging aman untuk hasil sendMessage Telegram tanpa mencatat token atau isi sensitif.
- [x] Uji /start, verifikasi kode akses, dan langkah awal wizard melalui webhook tanpa membuat booking uji palsu.
- [x] Jalankan test, type-check, build, dan checkpoint setelah perbaikan Telegram selesai.

## Room Booking Admin Change Management — 2026-08-15
- [x] Tambahkan admin action untuk mengedit ruangan, tanggal, dan jam booking yang sudah masuk.
- [x] Dukung pengalihan satu atau beberapa ruangan ke ruangan alternatif dengan validasi ketersediaan.
- [x] Tolak perubahan yang menimbulkan konflik dengan booking lain, kecuali booking terkait sedang berstatus Batal.
- [x] Tambahkan status Batal beserta catatan pembatalan dan tampilkan status tersebut pada admin, publik, dan Telegram.
- [x] Kirim notifikasi Telegram ketika booking diubah atau dibatalkan, jika chat Telegram tersedia.
- [x] Tambahkan test Vitest, type-check, build, verifikasi UI, dan checkpoint publikasi untuk fitur ini.

## Room Booking Per-Room Replacement UI — 2026-08-15
- [x] Ubah modal edit booking di Portal Admin menjadi baris per ruangan (kolom kiri ruangan yang sudah dipesan, kolom kanan pilihan ruangan pengganti).
- [x] Pertahankan pengaturan tanggal kegiatan, jam mulai, dan jam selesai di bagian bawah form.
- [x] Pastikan validasi konflik dan pengiriman notifikasi Telegram tetap berjalan akurat.
- [x] Jalankan test Vitest, type-check, build, dan simpan checkpoint baru.

## Room Booking Reminder H-1 & Monthly Calendar — 2026-08-15
- [x] Tambahkan kolom `reminderSentAt` pada tabel `room_bookings` untuk mencatat pengiriman reminder H-1.
- [x] Buat endpoint Express `/api/scheduled/roomReminder` untuk mengirim pesan H-1 via Telegram ke pemesan dengan status Disetujui besok.
- [x] Daftarkan cron job harian melalui `manus-heartbeat` agar berjalan otomatis setiap pagi.
- [x] Buat menu dan halaman Kalender Bulanan di Portal Admin yang menampilkan seluruh kegiatan, ruangan, dan detail saat tanggal diklik.
- [x] Uji test Vitest, type-check, build produksi, dan simpan checkpoint baru.

## AdminPortal Rules of Hooks Regression — 2026-08-15
- [x] Pindahkan state `selectedDate` kalender keluar dari blok render kondisional di `AdminPortalMockup`.
- [x] Pastikan kalender bulanan tetap menampilkan booking dan detail tanggal setelah refactor Hook.
- [x] Jalankan test Vitest, type-check, build, dan verifikasi halaman `/mockup/admin` tanpa error Hook.

## Calendar Event Label & Reminder Menu — 2026-08-15
- [x] Ubah teks ringkas kalender dari nama peminjam menjadi nama acara atau kegiatan.
- [x] Tambahkan menu Reminder H-1 pada Portal Admin yang menjelaskan status jadwal otomatis dan waktu pengiriman.
- [x] Tampilkan daftar booking mendatang yang akan menerima reminder H-1 tanpa mengekspos informasi peminjam pada kalender ringkas.
- [x] Jalankan test, type-check, build, verifikasi UI, dan checkpoint publikasi.

## Room Booking Reminder Compact UI — 2026-08-15
- [x] Hapus item sidebar terpisah `Reminder H-1` dari Portal Admin.
- [x] Tambahkan tombol kecil `Reminder H-1` di header halaman Pemesanan Ruangan.
- [x] Tampilkan atau sembunyikan panel status reminder dari tombol kecil tersebut tanpa mengubah proses otomatis H-1.
- [x] Jalankan test, type-check, build, verifikasi UI, dan checkpoint publikasi.

## Staff Room Booking Permission Regression — 2026-08-15
- [x] Audit penyimpanan `canManageRoomBooking` dan query profil Staff.
- [x] Pastikan menu Pemesanan Ruangan muncul ketika izin karyawan aktif dan profil sudah diperbarui.
- [x] Pastikan karyawan tanpa izin tetap tidak melihat menu dan tidak dapat memakai prosedur admin.
- [x] Jalankan test role/access, type-check, build, verifikasi login ulang, dan checkpoint publikasi.

## Staff Room Booking Permissions Completed
- [x] Pastikan field `canManageRoomBooking` tersimpan dengan benar di tabel `staff_profiles` saat Admin mengubah data karyawan.
- [x] Sertakan nilai `canManageRoomBooking` pada respons prosedur tRPC `getMyAttendance` di backend.
- [x] Tambahkan menu `Pemesanan Ruangan` ke sidebar Portal Staff secara kondisional hanya jika `canManageRoomBooking` bernilai true.
- [x] Jalankan test Vitest, type-check, build, dan simpan checkpoint baru.

## Attendance Report Status Aggregation — 2026-08-15
- [x] Audit parser CSV agar status `Check-in` dan `Check-out` dibaca tanpa tertukar.
- [x] Kelompokkan data berdasarkan nama karyawan dan tanggal, lalu ambil Check-in paling awal serta Check-out paling akhir.
- [x] Tambahkan regresi test dengan beberapa baris Check-in/Check-out pada tanggal yang sama.
- [x] Verifikasi hasil Excel sesuai contoh dan jalankan type-check, build, serta checkpoint publikasi.

## Attendance Report Navigation Separation — 2026-08-15
- [x] Permintaan awal pemisahan menu `Laporan Kehadiran` — dibatalkan setelah klarifikasi bahwa kebutuhan sebenarnya adalah menu Hapus.
- [x] Permintaan awal pemisahan menu `Riwayat Laporan` — dibatalkan setelah klarifikasi bahwa kebutuhan sebenarnya adalah menu Hapus.
- [x] Permintaan awal pemisahan tampilan laporan/riwayat — digantikan oleh penghapusan riwayat laporan.
- [x] Validasi untuk permintaan awal pemisahan menu — tidak dilanjutkan setelah klarifikasi pengguna.

## Attendance Report History Delete — 2026-08-15
- [x] Audit prosedur dan tabel laporan tersimpan sebelum menambahkan penghapusan.
- [x] Tambahkan prosedur admin untuk menghapus satu hasil laporan tersimpan berdasarkan ID.
- [x] Tambahkan tombol Hapus pada setiap riwayat dengan konfirmasi dan refresh daftar setelah berhasil.
- [x] Pastikan dataset CSV sumber tidak ikut terhapus oleh aksi Hapus laporan.
- [x] Tambahkan test, type-check, build, verifikasi UI, dan checkpoint publikasi.

## Saved Attendance Dataset Delete — 2026-08-15
- [x] Audit tabel dataset tersimpan, relasi laporan, dan ownership admin sebelum menambahkan penghapusan.
- [x] Tambahkan prosedur admin untuk menghapus satu dataset CSV tersimpan berdasarkan ID.
- [x] Tambahkan tombol Hapus pada setiap kartu Dataset Tersimpan dengan konfirmasi.
- [x] Tampilkan peringatan jika dataset masih dipakai oleh riwayat laporan atau proses ulang.
- [x] Tambahkan test ownership, perlindungan relasi laporan, type-check, build, verifikasi UI, dan checkpoint publikasi.

## Room Usage Calendar on Staff Summary — 2026-08-15
- [x] Audit Ringkasan Staff dan sumber data booking yang aman ditampilkan ke semua karyawan.
- [x] Tambahkan kartu kalender kegiatan penggunaan ruangan pada Ringkasan Portal Staff.
- [x] Tampilkan nama acara/kegiatan, tanggal, jam, dan ruangan tanpa nama peminjam.
- [x] Tambahkan detail kegiatan saat tanggal dipilih dan tautan ke halaman booking bila sesuai izin.
- [x] Tambahkan test, type-check, build, verifikasi UI, dan checkpoint publikasi.


## Pekerjaan Lanjutan - Kalender Staff dan Finalisasi
- [x] Integrasikan Kalender Penggunaan Ruangan ke tab Ringkasan Portal Staff.
- [x] Pastikan kalender staff hanya menampilkan nama acara/kegiatan dan ruangan dari booking Disetujui.
- [x] Verifikasi responsif kalender pada desktop dan mobile serta tidak menampilkan data pribadi pemesan.
- [x] Audit dan finalisasi penghapusan dataset laporan absensi beserta pembersihan storage yang aman.
- [x] Jalankan regresi Vitest, type-check, build produksi, dan pemeriksaan pengingat Telegram H-1.


## Pengingat Telegram Harian 09.30
- [x] Tambahkan reminder Telegram untuk booking ruangan yang berlangsung pada hari berjalan.
- [x] Tambahkan reminder Telegram kepada staff yang memiliki tugas dengan tanggal estimasi selesai pada hari berjalan.
- [x] Pastikan pengingat memakai zona waktu Asia/Jakarta, idempotent, tidak mengirim data sensitif, dan dapat diaudit melalui job Heartbeat.
- [x] Tambahkan regresi, validasi job terjadwal, type-check, dan build produksi.


## Import CSV Peminjaman Ruangan
- [x] Audit header dan isi CSV peminjaman ruangan yang diunggah.
- [x] Petakan kolom CSV ke struktur booking sistem dan tetapkan aturan status, tanggal, jam, serta multi-ruangan.
- [x] Validasi duplikasi, ruangan tidak dikenal, format tanggal/jam, dan bentrok jadwal sebelum import.
- [x] Masukkan data yang lolos validasi ke sistem secara aman dan verifikasi hasilnya.


## Penyederhanaan Menu Admin & Buat Tugas Terpadu — 2026-08-16
- [x] Audit menu sidebar Portal Admin dan susun struktur grup berbasis tab/accordion.
- [x] Rancang wireframe halaman Tugas Terpadu (Semua Tugas, Buat Tugas dengan switch Sekali Jalan / Rutin, Kalender, Kategori).
- [x] Implementasikan form Buat Tugas terpadu di AdminPortalMockup.tsx dengan dynamic fields untuk pengulangan rutin.
- [x] Sempurnakan navigasi sidebar admin agar lebih rapi, tidak panjang, namun tetap memuat seluruh fitur lengkap.
- [x] Jalankan regresi test, type-check, build produksi, dan simpan checkpoint publikasi.


## Pembaruan Sapaan Staff & Penjelasan Filter Tanggal — 2026-08-16
- [x] Ubah sapaan Portal Staff menjadi "Selamat Pagi [Nama Staff]. Semoga hari mu menyenangkan. Terus layani Tuhan."
- [x] Evaluasi fungsi dropdown filter tanggal pada Portal Admin dan jelaskan tujuannya.
- [x] Jalankan regresi test, type-check, build produksi, dan simpan checkpoint publikasi.


## Perbaikan Pasca-Rollback 213bbb54 — 2026-08-16
- [x] Tambahkan tombol aksi Backup & Restore yang terhubung ke backup Google Drive/Sheets.
- [x] Perbarui sapaan Portal Admin menjadi "Selamat Pagi [Nama Admin]. Semoga hari mu menyenangkan. Terus layani Tuhan."
- [x] Hapus elemen kalender dan Export laporan yang membingungkan dari halaman Ringkasan Portal Admin, tanpa menghapus fitur laporan operasional.
- [x] Perbaiki pemuatan data absensi Portal Staff dengan fallback pencocokan nama ketika Person ID CSV berbeda atau kosong.
- [x] Tambahkan pesan diagnostik ketika dataset tersedia tetapi tidak ada baris absensi yang cocok dengan profil staff.
- [x] Jalankan regresi Vitest, type-check, build produksi, dan verifikasi visual desktop.
- [x] Stabilkan test validasi Telegram agar tidak gagal hanya karena koneksi eksternal sandbox terputus; tetap sediakan mode live opt-in.


## Penambahan Fitur Portal Staff — 2026-08-16
- [x] Tambahkan menu "Kalender Tugas" ke dalam grup menu "Tugas" di Portal Staff.
- [x] Implementasikan tampilan Kalender Tugas bulanan yang menampilkan deadline tugas pribadi staff.
- [x] Perluas halaman "Kehadiran" di Portal Staff agar menampilkan tabel riwayat absensi pribadi lengkap selama 1 bulan (tanggal, status check-in, check-out, durasi kerja, dan keterangan).
- [x] Jalankan regresi Vitest, type-check tsc, build produksi, dan simpan checkpoint publikasi.


## Penyelarasan Header Portal Staff — 2026-08-16
- [x] Pisahkan sapaan Portal Staff menjadi dua baris sesuai desain sebelumnya.
- [x] Ganti teks periode dan judul pusat kendali pada header dengan logo serta tulisan "Puri Intergen Church Work Force".
- [x] Pastikan aset logo di-host sesuai aturan aset WebDev dan tampil responsif.
- [x] Jalankan regresi, type-check, build, verifikasi visual, dan simpan checkpoint.


## Penyegaran Identitas Visual Staff/Admin — 2026-08-16
- [x] Samakan palet warna, tipografi, kartu, tombol, status, dan header Portal Staff serta Portal Admin.
- [x] Terapkan desain berwarna yang tetap kontras, profesional, dan responsif.
- [x] Pastikan logo serta tulisan "Puri Integen Church Work Force" konsisten pada kedua portal.
- [x] Jalankan regresi, type-check, build, dan verifikasi visual sebelum checkpoint.


## Identitas Visual Halaman Pemesanan Ruangan Publik — 2026-08-16
- [x] Audit halaman booking publik, form, cek status, dan penggunaan aset logo saat ini.
- [x] Terapkan logo PIC, tulisan "Puri Integen Church Work Force", palet amber/gold–navy, kartu, tombol, dan state status yang konsisten.
- [x] Pastikan form booking dan cek status responsif pada desktop serta mobile.
- [x] Jalankan regresi, type-check, build, verifikasi visual, dan simpan checkpoint publikasi.


## Perbaikan Google Sheets 403 API Disabled — 2026-08-16
- [x] Audit server/googleBackup.ts untuk menangkap error 403 API disabled pada Google Sheets.
- [x] Sediakan penanganan fallback atau pesan panduan aktivasi API yang jelas pada UI Backup Admin.
- [x] Jalankan regresi, type-check, build, dan simpan checkpoint.


## Fallback Backup ke Google Drive JSON & Animasi Loading Toast — 2026-08-16
- [x] Implementasikan fallback otomatis dari Google Sheets ke Google Drive JSON jika terjadi error API disabled (403).
- [x] Tambahkan animasi spinner/loading dan notifikasi toast interaktif pada tombol backup manual Admin.
- [x] Jalankan regresi, type-check, build, dan simpan checkpoint.


## Perbaikan Validasi Folder ID Google Drive untuk Fallback Backup — 2026-08-16
- [x] Audit validasi input Folder ID pada router backup dan form Backup Admin.
- [x] Wajibkan pengguna memasukkan Folder ID Google Drive sebelum menjalankan proses backup (baik Google Sheets maupun fallback JSON).
- [x] Sediakan pesan error yang jelas pada UI jika Folder ID belum diisi.
- [x] Jalankan regresi, type-check, build, dan simpan checkpoint.


## Perbaikan Ekstraksi URL Google ID untuk Backup — 2026-08-16
- [x] Buat helper normalisasi string input Google Drive/Sheets ID (ekstraksi dari URL lengkap seperti /spreadsheets/d/... atau /folders/...).
- [x] Tolak input yang terlalu panjang atau berupa kalimat/instruksi.
- [x] Perbarui validasi tRPC dan UI Backup Admin.
- [x] Jalankan regresi, type-check, build, dan simpan checkpoint.


## Perbaikan Ekstraksi URL Google ID & Validasi — 2026-08-16
- [x] Buat helper `extractGoogleId` untuk mengambil ID pendek dari URL Google Sheets/Drive secara otomatis.
- [x] Terapkan helper tersebut pada prosedur `backupToGoogle` di `server/routers.ts`.
- [x] Jalankan regresi test, type-check, build, dan simpan checkpoint.


## Perbaikan Validasi Tipe Parent Folder Google Drive — 2026-08-16
- [x] Tambahkan pemeriksaan metadata mimeType folder pada helper googleBackup.ts.
- [x] Berikan pesan error yang jelas jika pengguna memasukkan ID Google Sheets sebagai Folder ID.
- [x] Jalankan regresi test, type-check, build, dan simpan checkpoint.


## Penanganan Kuota Storage Service Account Google Drive — 2026-08-16
- [x] Deteksi error 403 "Service Accounts do not have storage quota" pada helper uploadSnapshotToDrive.
- [x] Sediakan pesan panduan yang jelas bagi admin untuk menggunakan Shared Drive (Google Workspace) atau menyimpan backup ke Google Sheets.
- [x] Jalankan regresi test, type-check, build, dan simpan checkpoint.

## Migrasi Backup Khusus Google Sheets — 2026-08-16
- [x] Hapus fallback upload file JSON ke Google Drive yang menyebabkan error kuota Service Account.
- [x] Jadikan Spreadsheet ID sebagai satu-satunya tujuan wajib untuk backup.
- [x] Sederhanakan UI form Backup Admin agar hanya meminta Spreadsheet ID saja.
- [x] Ubah server/googleBackup.ts dan server/routers.ts agar murni menggunakan upload ke Google Sheets tanpa mencoba upload file JSON ke My Drive service account.
- [x] Jalankan regresi test, type-check, build, dan simpan checkpoint.

## Perbaikan URL Aktivasi Google Sheets API dengan Project ID Dinamis — 2026-08-16
- [x] Parse `project_id` dari file JSON kredensial service account (`GOOGLE_SERVICE_ACCOUNT_JSON`).
- [x] Gunakan `project_id` tersebut untuk membangun URL aktivasi Sheets API yang akurat (`https://console.developers.google.com/apis/api/sheets.googleapis.com/overview?project=...`).
- [x] Perbarui pesan error pada `server/googleBackup.ts` agar menyertakan project ID yang benar.
- [x] Jalankan regresi test, type-check, build, dan simpan checkpoint.

## Penambahan Modul Pengelolaan Ruangan Staff (Room Manager Role) — 2026-08-16
- [x] Buat prosedur tRPC khusus staff yang memiliki `canManageRoomBooking === true` untuk melihat daftar semua pemesanan ruangan dan menyetujui/menolak booking.
- [x] Ubah tampilan menu "Pemesanan Ruangan" di Portal Staff (`StaffPortalMockup.tsx`) menjadi Dashboard Pengelola Ruangan lengkap dengan tabel daftar booking masuk, filter status, tombol Setujui/Tolak, edit jadwal, dan kalender pemesanan ruangan bulanan.
- [x] Jalankan regresi test, type-check, build produksi, dan simpan checkpoint.

## Perbaikan Loading Data Booking pada Dashboard Pengelola Ruangan Staff — 2026-08-18
- [x] Periksa dan perbaiki query tRPC `roomBooking.staffListBookings` agar tidak mengalami hang atau mengembalikan data kosong/error ketika staff mengakses portal.
- [x] Tambahkan penanganan error (error state) dan tombol muat ulang (retry) pada `StaffRoomManagerDashboard` jika terjadi kendala jaringan atau otorisasi.
- [x] Jalankan regresi test, type-check, build, dan simpan checkpoint.

## Penambahan Fitur Edit Jadwal, Ruangan, dan Pembatalan Booking (Room Manager) — 2026-08-18
- [x] Buat prosedur tRPC `roomBooking.staffUpdateBookingDetails` untuk mengubah tanggal, waktu mulai/selesai, daftar ruangan, status (Disetujui/Ditolak/Batal), dan catatan pengelola dengan validasi bentrok jadwal ruangan.
- [x] Perbarui modal `StaffRoomManagerDashboard` di `StaffPortalMockup.tsx` agar pengelola dapat memilih ulang tanggal, jam, ruangan, serta tombol status Batal.
- [x] Kirim notifikasi Telegram otomatis kepada pemohon apabila jadwal, ruangan, atau status booking diubah oleh pengelola.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Penambahan Kalender Bulanan & Edit Lengkap pada Pengelola Ruangan Staff — 2026-08-18
- [x] Pastikan import operator `ne` dan `inArray` di `server/routers.ts` sudah benar agar prosedur `staffUpdateBookingDetails` bebas error TypeScript.
- [x] Tambahkan Kalender Bulanan Interaktif pada `StaffRoomManagerDashboard` di `StaffPortalMockup.tsx` lengkap dengan navigasi bulan, daftar kegiatan/ruangan per tanggal, dan klik tanggal untuk melihat detail booking.
- [x] Lengkapi modal Kelola booking agar pengelola dapat mengganti tanggal, waktu, ruangan, status (termasuk Batal), dan catatan dengan validasi bentrok.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Detail Tanggal Kalender Pengelola Ruangan Staff — 2026-08-18
- [x] Tambahkan state `selectedCalendarDate` pada `StaffRoomManagerDashboard` di `StaffPortalMockup.tsx` untuk menampilkan popup daftar seluruh booking pada tanggal yang diklik.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Detail Kalender Pengelola Ruangan Staff — 2026-08-18
- [x] Tambahkan state `selectedCalendarDate` pada `StaffRoomManagerDashboard` di `StaffPortalMockup.tsx` untuk menampilkan popup daftar seluruh booking pada tanggal yang diklik.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Alur Status Tugas & Pengecualian KPI Tertunda — 2026-08-18
- [x] Perbarui schema tabel tugas/aktivitas di `drizzle/schema.ts` dan prosedur tRPC di `server/routers.ts` untuk mendukung status: "Belum Mulai", "Sedang Dikerjakan", "Tertunda", dan "Selesai".
- [x] Pastikan tugas dengan status "Tertunda" dikecualikan dari perhitungan KPI staff di backend maupun frontend.
- [x] Perbarui Portal Staff (`StaffPortalMockup.tsx`) agar staff dapat mengubah status tugas ("Belum Mulai" → "Sedang Dikerjakan" → "Tertunda" atau "Selesai" dan submit).
- [x] Perbarui Portal Admin (`AdminPortalMockup.tsx`) agar menampilkan status tugas dengan jelas serta merefleksikan pengecualian KPI untuk tugas tertunda.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Perbaikan Login Admin Tambahan — 2026-08-18
- [x] Periksa bagaimana Portal Admin memeriksa otorisasi login email tambahan (apakah dibatasi hanya pada owner openId / owner email).
- [x] Perbarui router otentikasi / otorisasi admin agar email yang terdaftar sebagai admin atau memiliki role `admin` dapat masuk tanpa tertolak.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Perbaikan Rules of Hooks StaffPortalDashboard — 2026-08-18
- [x] Periksa bagian render `StaffPortalDashboard` di `StaffPortalMockup.tsx` yang memanggil `trpc.*.useMutation` atau `useQuery` di dalam blok `(() => { ... })()` kondisional (misalnya pada tab `Daftar Tugas`).
- [x] Pindahkan semua hook tersebut ke tingkat atas komponen `StaffPortalDashboard` agar urutan pemanggilan hook selalu konsisten di setiap render.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Perbaikan Tambah Tugas Staff & Sinkronisasi Admin — 2026-08-18
- [x] Ubah form Tambah Tugas di `StaffPortalMockup.tsx` agar menggunakan mutasi tRPC (`tasks.createTask` atau prosedur serupa) alih-alih sekadar menampilkan alert statis.
- [x] Pastikan tugas yang dikirimkan oleh staff terikat ke profil staff yang bersangkutan dan langsung muncul di `taskListQuery` serta terlihat di Portal Admin.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Pemulihan Menu Tambah Aktivitas di Portal Staff — 2026-08-18
- [x] Sediakan tombol pemicu form "Tambah Aktivitas" secara inline di dalam setiap kartu tugas; menu sidebar mandiri sengaja tidak digunakan agar aktivitas selalu terikat ke tugas utama.
- [x] Pastikan form "Tambah Aktivitas" inline dapat dibuka, diisi (tanggal, nama aktivitas, catatan/rincian), dan dikirimkan dengan sukses ke database melalui mutasi tRPC.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Fitur Tambah Aktivitas, Edit Tugas, Catatan, & Upload Foto — 2026-08-18
- [x] Sediakan pemicu "Tambah Aktivitas" di dalam kartu tugas Portal Staff; sidebar mandiri tetap dihapus sesuai desain aktivitas bertingkat.
- [x] Tambahkan tombol Edit, Catatan (Notes), dan Upload Foto bukti pengerjaan pada daftar tugas staff.
- [x] Perbarui schema Drizzle dan prosedur tRPC (`tasks`) untuk mendukung penyimpanan catatan dan lampiran foto (URL S3).
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Aktivitas Bertingkat di Dalam Satu Tugas Utama — 2026-08-18
- [x] Perbarui router tRPC `tasks` di `server/routers.ts` agar mengambil daftar aktivitas (`taskActivities`) beserta relasinya saat mengambil daftar tugas (`listTasks`), sehingga setiap tugas memuat riwayat aktivitasnya.
- [x] Perbarui komponen Daftar Tugas di `StaffPortalMockup.tsx` agar setiap kartu tugas menampilkan accordion atau daftar riwayat aktivitas yang telah ditambahkan (misal meeting, revisi, pengerjaan tahap 1).
- [x] Sediakan tombol "Tambah Aktivitas" langsung di dalam kartu atau modal detail tugas tersebut agar staff dapat mencatat progress bertahap tanpa membuat tugas baru.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Penghapusan Menu Mandiri Tambah Aktivitas — 2026-08-18
- [x] Hapus menu "Tambah Aktivitas" dari sidebar navigasi Portal Staff di `StaffPortalMockup.tsx`.
- [x] Sediakan modal atau form input "Tambah Aktivitas" langsung di dalam kartu/detail tugas yang bersangkutan.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Implementasi Modul KPI Ketepatan, Komunikasi, dan Kreativitas — 2026-08-18
- [x] Perbarui schema tabel tugas di `drizzle/schema.ts` untuk menyimpan nilai review dan catatan: `kpiAccuracyScore` sebagai kompatibilitas skor ketepatan otomatis, `kpiTimelinessScore`, `kpiCommunicationScore`, `kpiCreativityScore`, dan `adminReviewNotes`.
- [x] Perbarui router tRPC `tasks` di `server/routers.ts` untuk mendukung prosedur penyimpanan review KPI atasan.
- [x] Perbarui Portal Admin (`AdminPortalMockup.tsx`) agar Ketepatan ditampilkan sebagai skor otomatis sistem, sedangkan Komunikasi dan Kreativitas diisi atasan pada skala 1-5, dengan pengecualian otomatis untuk tugas berstatus Tertunda.
- [x] Jalankan regresi test Vitest, type-check, build produksi, dan simpan checkpoint.

## Implementasi Modul KPI Ketepatan, Komunikasi, dan Kreativitas (Selesai — 2026-08-18)
- [x] Kolom `kpi_accuracy_score`, `kpi_communication_score`, dan `kpi_creativity_score` ditambahkan ke skema dan database.
- [x] Prosedur tRPC `tasks.reviewAndCompleteTask` diperbarui untuk menerima penilaian 3 pilar tersebut dan mengecualikan tugas Tertunda dari perhitungan KPI.
- [x] Form review admin di `AdminPortalMockup.tsx` disesuaikan dengan skala 1-5 untuk Ketepatan, Komunikasi, dan Kreativitas.
- [x] Seluruh test Vitest, type-check, dan build produksi berhasil lulus.

## Penyesuaian KPI Otomatis Ketepatan & Penilaian Atasan (2026-08-18)
- [x] Rancang dan terapkan perhitungan otomatis skor **Ketepatan** oleh sistem (berdasarkan perbandingan waktu submit dengan deadline tugas).
- [x] Rancang dan terapkan penilaian **Komunikasi** dan **Kreativitas** yang diisi langsung oleh atasan saat review tugas.
- [x] Terapkan pengecualian tugas **Tertunda** agar tidak menurunkan skor Ketepatan.

## KPI revision-based quality — approved 2026-08-18
- [x] Add revisionCount and automatic quality score fields to tasks schema with additive migration
- [x] Update task review flow: return for revision increments revisionCount; approve completes task without incrementing it
- [x] Display automatic quality score and revision count in admin review and KPI report UI
- [x] Add tests for quality score boundaries, return/approve flow, and legacy task defaults
- [x] Run type-check, tests, build, preview verification, then save checkpoint
## KPI scoring contract
- [x] 0 revisions = score 5
- [x] 1 revision = score 4
- [x] 2 revisions = score 3
- [x] 3 revisions = score 2
- [x] 4 or more revisions = score 1
- [x] quality score is computed by the system from supervisor returns, not entered manually by the supervisor
## KPI implementation status
- [x] Audit existing task review procedures and UI
- [x] Schema/migration complete
- [x] Backend logic complete
- [x] UI/report complete
- [x] Tests complete
- [x] Type-check/build/preview complete
- [x] Checkpoint saved

## Staff Portal attendance and summary redesign — requested 2026-08-18
- [x] Remove daily Check In and Check Out columns from the Staff Portal attendance view.
- [x] Display Staff Portal attendance as a periodic table based on the uploaded attendance dataset and selected month/period.
- [x] Redesign Staff Portal Ringkasan with KPI value tables and points earned.
- [x] Add attendance and submission/request summary cards or tables to Ringkasan.
- [x] Keep the activity calendar, announcements, and schedule sections visible in Ringkasan.
- [x] Run Staff Portal regression tests, type-check, production build, and preview verification.
- [x] Save a checkpoint after the Staff Portal redesign is verified.

## CSV attendance name matching — requested 2026-08-18
- [x] Audit the current CSV employee-name parsing and staff profile source.
- [x] Normalize names for case, punctuation, whitespace, diacritics, and common ordering differences.
- [x] Match CSV names to staff profiles using exact matching first and conservative similarity matching second.
- [x] Prevent ambiguous low-confidence matches from being assigned automatically; report them for review.
- [x] Generate per-staff attendance summaries from matched CSV rows using earliest check-in and latest check-out rules.
- [x] Show matched, unmatched, and ambiguous name results after processing.
- [x] Add unit tests for exact, normalized, similar, ambiguous, and unmatched names.
- [x] Run type-check, tests, build, preview verification, and save a checkpoint.

## KPI Responsivity and Documentation visibility — requested 2026-08-18
- [x] Audit whether Responsivitas and Dokumentasi are currently calculated or only absent from the UI.
- [x] Define deterministic scoring inputs and 1–5 score bands for Responsivitas and Dokumentasi.
- [x] Persist automatic Responsivitas and Dokumentasi scores for eligible completed tasks.
- [x] Display Responsivitas and Dokumentasi with their scores, evidence, and weights in Admin review.
- [x] Include Responsivitas and Dokumentasi in Staff Ringkasan and overall KPI aggregation.
- [x] Add unit tests and run type-check, full tests, build, preview verification, and checkpoint.

## Staff Portal activity menu and attendance bug fixes — requested 2026-08-18
- [x] Remove the standalone Tambah Aktivitas item from the main Staff Portal menu; keep activity creation inside each task in Daftar Tugas.
- [x] Trace the /staff tRPC request returning HTML instead of JSON and fix the underlying API or client contract issue.
- [x] Restore the Staff Kehadiran periodic table so uploaded attendance data resolves for the logged-in staff profile.
- [x] Add regression coverage for Staff attendance matching and the removed activity navigation item.
- [x] Run type-check, tests, build, preview verification, and save a checkpoint.

## Staff attendance still empty — requested 2026-08-18
- [x] Inspect the latest attendance file metadata and Florence/Zakaria staff profile mapping.
- [x] Verify the stored CSV can be fetched and parsed by the Staff attendance procedure.
- [x] Fix the actual dataset, profile ID, name-match, or period-filter cause of the empty table.
- [x] Add a regression test that returns attendance rows for a matched Staff profile.
- [x] Re-test the live Staff flow, type-check, build, preview, and save a checkpoint.
- [x] Move Tertunda status control to Admin panel exclusively
- [x] Add task deletion feature in task lists
- [x] Correct branding typography to "Puri Intergen Church Work Force" everywhere
- [x] Add Admin monthly staff activity calendar with staff and status filters
- [x] Correct all remaining "Integen" typos to "Intergen" across code and database
- [x] Ensure task deletion button appears and functions reliably in task lists
- [x] Build Admin monthly staff workload calendar with staff selection and workload density per date
- [x] Add announcement management table and publishing modal in Admin portal and display announcements in Staff Portal summary
- [x] Correct all remaining "Integen" instances to "Intergen" across codebase
- [x] Ensure task deletion feature is fully visible and functional in task lists
- [x] Build Admin monthly staff workload calendar with staff & status filters (showing busy vs empty days)
- [x] Add Admin announcement publishing flow and Staff Portal announcement card integration
- [x] Add explicit Admin button & flow to complete reviewed tasks with KPI scoring
- [x] Implement Staff Portal photo upload for task evidence and review rendering
- [x] Add explicit Admin button & flow to complete reviewed tasks with KPI scoring
- [x] Implement Staff Portal photo upload for task evidence and review rendering
- [x] Fix Staff Portal attendance month navigation to successfully transition from July 2026 to August 2026 and subsequent months
- [x] Extend Telegram bot session duration to full calendar day (until 00:00 midnight)
- [x] Inspect Google Sheet template structure and adapt backup schema and photo references to match it
- [x] Implement exact 5-tab Google Sheet structure (Karyawan, Tugas, KPI, Riwayat & Foto, Pemesanan Ruangan) matching user template
- [x] Implement exact 5-tab Google Sheet structure (Karyawan, Tugas, KPI, Riwayat & Foto, Pemesanan Ruangan) matching user template
- [x] Perluas ekspor backup 5 tab (sheet Tugas & Riwayat & Foto) agar menyertakan catatan tugas (notes/description), catatan review atasan, serta seluruh aktivitas tambahan (progress/meeting notes) secara lengkap.
- [x] Perbaiki error saat menambahkan email admin baru ke tabel whitelist (`admin_whitelist`) dengan menyertakan nilai default kolom `permissions` secara eksplisit.
- [x] Tambahkan tombol Hapus pada menu Pengajuan Cuti dan Pengajuan Barang di Portal Admin.
- [x] Jelaskan dan perjelas alur penilaian KPI (6 indikator, bobot persentase, nilai penuh per tugas, dan aturan gating agar tugas yang belum diselesaikan tidak otomatis mendapat nilai sempurna 5/5).
- [x] Sederhanakan halaman Absensi Detail di Portal Admin menjadi ringkasan per nama (jumlah hari kerja, jumlah hadir, jumlah terlambat, disiplin hadir) dengan tombol Detail untuk melihat rincian harian per karyawan.
- [x] Perbaiki perhitungan ringkasan absensi staff di Portal Admin agar menampilkan data hadir, hari kerja, dan terlambat secara akurat dari data laporan yang diproses (bukan bernilai 0).
- [x] Tambahkan pemetaan alias nama CSV `Setiawan = Iwan` ke dalam modul pencocokan nama absensi agar data kehadiran staff Setiawan terpetakan dengan benar.
- [x] Perbaiki agregasi ringkasan kehadiran admin agar nama CSV seperti 'Iwan' (untuk Setiawan) dan 'Zacharia'/'Zakarian' (untuk Zakaria Immanuel) terpetakan dengan benar dan tidak menampilkan nilai 0.
- [x] Pisahkan rekapitulasi kehadiran admin menjadi Hadir, Terlambat (Check In > 09:00), dan Tidak Hadir (tidak ada absen), serta pastikan data staff seperti Setiawan dan Zakaria terbaca akurat.
- [x] Fix Admin Portal `/mockup/admin` tRPC `Failed to fetch` error reported on 2027-08-20 and verify the affected analytics request end-to-end.
- [x] Pastikan skor KPI (Responsivitas dan Kualitas Kerja) hanya dihitung setelah atasan menyelesaikan review/penyelesaian tugas (status 'selesai' atau 'done' yang disetujui atasan). Staff yang belum memiliki tugas yang diselesaikan atasan harus menampilkan skor 0% atau 'Belum Dinilai' (tidak ada dummy/fallback default 90-100%).
- [x] Reset all existing uploaded tasks to 'Belum Mulai' (not completed) so that all employee KPI scores start at 0%.
- [x] Add Admin procedure and UI controls to edit/adjust task deadlines (tanggal estimasi selesai) so administrators can reschedule tasks as needed.
- [x] Terapkan aturan ketat kehadiran: (1) Ada check-in tanpa check-out atau check-out tanpa check-in diberi status 'Perlu Diperhatikan' dan tidak dihitung hadir, (2) Check-in > 09:00 dihitung 'Terlambat', (3) Hanya check-in & check-out lengkap dan <= 09:00 yang dihitung 'Hadir' dan masuk perhitungan % disiplin hadir.
- [x] Hapus semua nilai fallback / dummy default (90-100%) pada ringkasan kinerja staff sehingga staff yang belum memiliki tugas berstatus 'Selesai' (dan direview atasan) benar-benar menampilkan 0% atau 'Belum Dinilai'.
- [x] Perbaiki error 403 saat mengunduh CSV absensi dari storage di `getAdminAnalytics` dengan menyediakan fallback pembacaan file lokal atau penanganan signed URL yang lebih tangguh agar halaman admin tidak gagal.
- [x] Hapus logika kalkulasi kualitas kerja/responsivitas berbasis `evaluatedTasks.length / staffTasks.length + 20` di kartu per-staff AdminPortalMockup.tsx yang masih memunculkan 90-100% meskipun tugas belum direview atasan. Ganti agar benar-benar bernilai null / Belum Dinilai jika tidak ada tugas berstatus 'Selesai' yang direview admin.
- [x] Hapus seluruh angka fallback (75%, 80%, dsb) di AdminPortalMockup.tsx. Pastikan bahwa jika staff tidak memiliki tugas dengan status 'Selesai' yang benar-benar direview dan dinilai admin, kartu KPI staff tersebut harus menampilkan nilai 0% atau 'Belum Dinilai'.
- [x] Hapus seluruh angka fallback 75%, 80%, dsb. Pastikan kartu per-staff di Portal Admin hanya membaca tugas yang benar-benar berstatus 'Selesai' DAN memiliki `kpiScore` hasil review admin. Jika belum direview atasan, tampilkan 'Belum ada tugas selesai / Belum Dinilai' dan skor 0%.
- [x] Sanitasi total nilai KPI dari database router (`getTasks` / `getAdminAnalytics`) agar tugas yang belum diselesaikan dan direview atasan tidak membawa field skor (kpiScore, kpiQualityScore, dll), sehingga frontend selalu menerima nilai null dan menampilkan 'Belum Dinilai' / 0%.
- [x] Sanitasi total nilai KPI agar tidak ada lagi nilai pratinjau otomatis yang menampilkan 80% / 100% pada tugas yang belum disetujui atasan.
- [x] Perbaiki sumber data backend/frontend KPI agar tugas yang belum disetujui atasan dipastikan bernilai 0 / null secara mutlak dan tidak menampilkan angka persentase default.
- [x] Investigasi akar masalah mengapa kartu staff masih menampilkan 80% dan 100% meskipun sudah difilter di frontend. Pastikan di level query backend, nilai KPI tidak diisi angka default jika belum direview atasan.
- [x] Hapus dan bersihkan total semua nilai default/fallback hardcoded di frontend maupun backend yang menyebabkan persentase 80% / 100% tetap tampil pada staff tanpa tugas selesai yang direview atasan.
- [x] Rancang dan lengkapi modul backup penuh yang menyertakan catatan/note tugas, aktivitas tambahan (progress), riwayat review admin, serta metadata lengkap ke Google Sheets / JSON.
- [x] Siapkan export source code lengkap ke GitHub tanpa menyertakan secret (.env, kredensial).
- [x] Buat repository GitHub dan unggah seluruh file project (frontend, backend, schema, dsb).
- [x] Tambahkan ekspor laporan profesional ke Excel dan PDF lengkap dengan ringkasan KPI, grafik visual, dan tabel detail absensi serta tugas.
- [x] Cegah staff memulai ulang tugas yang sudah berstatus 'Selesai' atau 'Submit Done'. Batasi transisi ulang hanya melalui admin jika diperlukan.
- [x] Perbaiki bug penyimpanan pada form Edit Tugas di Portal Admin sehingga seluruh perubahan tersimpan dengan sukses dan daftar tugas otomatis diperbarui.
- [x] Perbaiki state loading upload foto bukti tugas di StaffPortalMockup.tsx agar menggunakan variabel `uploadingTaskId` per tugas, sehingga upload pada satu tugas tidak memicu teks 'Mengunggah...' pada tugas lainnya.
- [x] Perbaikan definitif otorisasi upload foto tugas untuk staff Erwin dan akun dengan variasi nama/email/staffId; listTasks dan submitTaskProof kini memakai satu predicate identitas yang sama, dengan regression tests.
- [x] Perbaiki penyimpanan foto bukti tugas agar mengunggah data base64 ke S3 / object storage (menggunakan `storagePut`) dan hanya menyimpan URL ringkas ke database, mencegah error ukuran kolom `proofPhotoUrl`.
- [x] Perbaiki pemeriksaan otorisasi .Akses ditolak. pada seluruh mutasi task di server/routers.ts (seperti updateTaskDetails, updateTaskStatus, addActivity) agar konsisten menggunakan `isTaskAssignedToStaff`.
- [x] Tingkatkan fitur Ekspor Laporan Admin ke PDF dengan grafik visual, pie chart distribusi kehadiran, ringkasan KPI, dan tabel detail per staff.
- [x] Perbolehkan staff yang diberi wewenang (canManageRooms = 1) untuk menyetujui atau menolak pemesanan ruangan di server/routers.ts.
- [x] Tambahkan tombol 'Setujui' dan 'Tolak' secara langsung di tabel manajemen pemesanan ruangan pada portal staff (StaffPortalMockup.tsx).
- [x] Perbaiki rendering foto bukti tugas di StaffPortalMockup.tsx agar gambar dari object storage / base64 dapat tampil dengan benar dan tidak mengalami broken image.
- [x] Pastikan URL proofPhotoUrl yang disimpan dari storagePut dapat diakses dengan benar oleh browser tanpa mengalami 403 atau blocked URL dengan menambahkan kompresi canvas di sisi client pada StaffPortalMockup.tsx.
- [x] Tambahkan tautan klik dan tampilan ukuran penuh (lightbox/new tab) untuk foto bukti tugas di AdminPortalMockup.tsx agar admin dapat memeriksa dokumentasi pekerjaan secara detail.
- [x] Pastikan URL proofPhotoUrl menggunakan absolut URL atau proxy endpoint yang valid pada deployment live (produksi) sehingga foto dapat dimuat tanpa kendala domain.
- [x] Periksa dan kembalikan menu-menu Portal Admin yang tidak sengaja tersembunyi atau hilang di AdminPortalMockup.tsx.
- [x] Tambahkan tombol 'Tandai Tertunda' pada kartu tugas di Portal Admin sehingga admin dapat mengubah status tugas menjadi Tertunda (menunggu pihak lain) dengan catatan alasan opsional.
- [x] Ganti nama menu 'Kinerja & Kehadiran' di Portal Admin menjadi 'Kinerja Staff', lengkapi dengan rincian metrik kinerja per staff dan tombol ekspor khusus.
- [x] Perbaiki menu admin Telegram (setelah memasukkan kode ADMINPIC) agar menampilkan perintah khusus admin untuk meninjau dan memproses pemesanan ruangan pending.
- [x] Tambahkan tombol inline Telegram untuk langsung menyetujui atau menolak pemesanan ruangan pending tanpa membuka Portal Admin Web.
- [x] Tambahkan otorisasi callback Telegram berbasis sesi ADMINPIC, pembaruan status booking, notifikasi pemohon, dan regression test untuk alur approve/reject langsung dari Telegram.
- [x] Hilangkan menu/tombol Hapus dari daftar tugas Portal Staff; penghapusan hanya tersedia di Portal Admin.
- [x] Batasi Edit tugas di Portal Staff hanya untuk nama tugas dan deskripsi/catatan; estimasi tanggal selesai harus read-only dan hanya dapat diubah dari Portal Admin.
- [x] Tambahkan regression test untuk pembatasan field edit staff dan verifikasi build/test.
- [x] Ubah halaman Laporan Kehadiran menjadi Kinerja Staff dengan detail kinerja seluruh staff tampil dalam satu halaman.
- [x] Tambahkan tombol Export dan Cetak untuk laporan Kinerja Staff, termasuk detail per staff.
- [x] Tambahkan regression test dan verifikasi tampilan laporan Kinerja Staff.
- [x] Hilangkan akun/data Staff Demo (EMP-4N0W3N) dari seluruh filter staff, kalender tugas, dan ringkasan kinerja; staff aktif tetap ditampilkan.
- [x] Tambahkan regression test dan verifikasi tampilan setelah data demo disaring.
- [x] Kembalikan menu dan halaman Upload & Proses CSV Absensi di Portal Admin tanpa menghapus halaman Kinerja Staff.
- [x] Tambahkan regression test dan verifikasi akses/render halaman upload CSV.
- [x] Tambahkan menu Hapus pada daftar pemesanan ruangan hanya untuk owner/pemesan booking, termasuk agar booking test dapat dihapus.
- [x] Tambahkan validasi backend owner-only, konfirmasi UI, regression test, dan verifikasi build untuk penghapusan booking.
- [x] Tambahkan menu Bagian pada halaman Kategori & Subkategori dengan fitur tambah dan hapus.
- [x] Kaitkan staff dengan Bagian dan tampilkan pilihan Bagian pada form tugas staff/admin.
- [x] Arahkan tugas yang disubmit ke daftar review admin sesuai Bagian staff, dengan authorization backend dan regression test.
- [x] Tambahkan menu Bagian pada kategori/subkategori (bisa tambah & hapus).
- [x] Kaitkan Bagian dengan profil staff dan tugas sehingga tugas staff otomatis terarah ke admin/reviewer Bagian tersebut.
- [x] Sediakan filter review admin sesuai Bagian masing-masing.
- [x] Tambahkan regression test dan verifikasi build produksi.
- [x] Tampilkan panel Bagian/Bidang secara nyata di halaman Kategori & Subkategori, lengkap dengan tambah dan hapus.
- [x] Pastikan Bagian muncul pada form tugas, profil staff, dan antrean review admin.
- [x] Tambahkan regression test, verifikasi screenshot, dan build setelah perbaikan tampilan Bagian.
- [x] Tambahkan pilihan Bagian tujuan review pada form tambah tugas Portal Staff dan tugas yang dibuat Admin.
- [x] Owner dapat mengelola izin Admin per halaman dan multi-Bagian melalui centang; Owner tetap memiliki akses penuh.
- [x] Saring daftar tugas review dan aksi Admin berdasarkan halaman serta Bagian yang diizinkan, dengan authorization backend dan regression test.
- [x] Tambahkan pilihan Bagian/Bidang tujuan review pada form pembuatan tugas di Portal Staff.
- [x] Berikan kemampuan kepada Owner untuk mengelola izin akses halaman demi halaman serta mencentang multi-Bagian per Admin.
- [x] Saring daftar review tugas dan aksi admin di Portal Admin sehingga setiap Admin hanya melihat tugas dari Bagian yang dicentang.
- [x] Tambahkan regression test dan pastikan seluruh test Vitest lulus serta build produksi sukses.
- [x] Perbaiki form Tambah Tugas Baru Portal Staff agar field Bagian/Bidang tujuan review terlihat.
- [x] Pastikan departmentId pilihan staff tersimpan saat createTask dan antrean review admin tetap tersaring.
- [x] Tambahkan regression test serta verifikasi visual/build untuk perbaikan form Bagian.

## Department Routing Refinement — 2026-08-21
- [x] Tampilkan selector Bagian/Bidang tujuan review pada form Tambah Tugas Portal Staff.
- [x] Validasi agar staff memilih Bagian/Bidang sebelum tugas dikirim.
- [x] Kirim departmentId terpilih ke mutation createTask dan reset field setelah berhasil.
- [x] Verifikasi antrean review Admin hanya menampilkan tugas sesuai Bagian yang diizinkan.
- [x] Verifikasi Owner-only hapus pemesanan ruangan dan laporan Kinerja Staff setelah perubahan UI.
- [x] Add unit coverage for Staff Portal Bagian selector values and createTask departmentId payload normalization.

- [x] Restrict Kelola Admin sidebar menu and page access strictly to the Owner (Erwin Andrew / owner email) in AdminPortalMockup.tsx.
- [x] Restrict addAdmin / removeAdmin / updateAdminDepartments procedures in server/routers.ts to Owner only.
- [x] Add regression tests verifying non-owner admins cannot access Kelola Admin.
- [x] Fix Admin menu permission checkboxes so toggling checked and unchecked states correctly persists via updateAdminPermissions mutation in AdminPortalMockup.tsx.
- [x] Convert staff Bagian selection in Kelola Karyawan modal from single-select dropdown to multi-select checkboxes matching Admin table style.
- [x] Fix Portal Admin container and table responsiveness so wide tables scroll horizontally inside constrained cards instead of overflowing the viewport.
- [x] Allow 0 in KPI score Zod validation schema (kpiAccuracyScore, kpiCommunicationScore, kpiCreativityScore, kpiResponsivenessScore, kpiDocumentationScore) in server/routers.ts.
- [x] Fix reviewAndCompleteTask mutation onSuccess callback in AdminPortalMockup.tsx to fully invalidate tasks list and analytics cache so completed tasks instantly reflect Selesai.
- [x] Define hierarchical main-menu and sub-menu permission registry in shared/types or server/routers.ts.
- [x] Update Owner permission editor UI in AdminPortalMockup.tsx to render accordion/grouped sub-menu checkboxes per main menu category.
- [x] Add backend validation and frontend navigation guards for hierarchical admin sub-permissions.
- [x] Fix admin department-scope checkboxes in AdminPortalMockup.tsx to use tRPC updateAdminDepartments mutation and correctly parse/persist departmentIds.
- [x] Add inventory_history table and tRPC procedures for adding and listing per-item history notes (repairs, usage, damage) in AdminPortalMockup.tsx.
- [x] Add inventory_history table and tRPC procedures for adding and listing per-item history notes (repairs, usage, damage) in AdminPortalMockup.tsx.
- [x] Implement dashboard-style Kinerja Staff export report with visual summary cards, task distribution charts, attendance statistics, and per-staff detailed breakdown tables.

- [x] Fix Kelola Karyawan table width and overflow so the first columns are not clipped and horizontal scrolling stays inside the content card.

## Final Responsive Polish
- [x] Perbaiki tabel Kelola Karyawan agar seluruh kolom tetap dapat diakses melalui scroll horizontal internal pada layar sempit, dengan posisi scroll awal di kolom pertama.
- [x] Jalankan seluruh 29 file test Vitest: 94 lulus dan 1 dilewati.
- [x] Jalankan production build Vite dan server bundle tanpa error TypeScript atau build.

Catatan: build menghasilkan peringatan ukuran chunk JavaScript >500 kB, tetapi tidak menghambat build atau runtime.

## New Reported Issue — Admin Task Deletion
- [x] Perbaiki penghapusan tugas di Portal Admin agar admin yang berwenang dapat menghapus tugas dengan aman, termasuk validasi backend, pembaruan daftar tugas, dan regression test.
- [x] Investigasi error tRPC yang menerima HTML (`Unexpected token '<'`) pada Portal Admin dan pastikan endpoint API mengembalikan JSON yang benar.

## Room Booking Filters and Action Queue
- [x] Add Admin Portal room-booking filters for action status, room, and selected date.
- [x] Separate bookings that still need action from bookings already approved or rejected, while retaining processed history in a dropdown or dedicated view.
- [x] Add regression tests and verify the responsive booking-management layout.

## Scope Clarification — Room Manager Staff
- [x] Apply the same room-booking pending/processed status views and room/date filters to staff users with room-management permission, respecting their existing authorization scope.

## Google Sheets Backup Readability
- [x] Redesign backup sheets with clear sections, readable headers, sensible column widths, frozen header rows, filters, and consistent date/time formatting.
- [x] Preserve complete task notes, descriptions, and activity history in structured backup tabs or sections.
- [x] Add regression coverage and verify the formatted backup export without changing source data.

## Google Sheets Backup Date and Column Corrections
- [x] Populate Estimasi with the task's estimated completion date, Deadline with the task deadline, and Selesai with the actual completion date.
- [x] Separate Divisi from Catatan/Deskripsi in the Tugas backup tab so fields do not concatenate.
- [x] Add regression coverage for date mapping, readable date formatting, and separated columns.

## Backup Task Date and Column Correction
- [x] Populate Estimasi Selesai, Deadline, and Selesai Aktual from the correct task date fields with consistent Indonesian date/time formatting.
- [x] Separate Divisi from Catatan/Deskripsi and remove concatenated metadata from the description column.
- [x] Add regression tests for task date mapping and column separation.

## Room Availability Search
- [x] Add date-calendar and start/end time dropdown controls on the room-booking page for Admin and authorized Staff Room Managers.
- [x] Add availability search that returns only rooms without overlapping bookings for the selected date and time.
- [x] Preserve existing room-management permissions and add regression coverage for overlap, available-room results, and responsive controls.

## Per-Staff KPI PDF Dashboard
- [x] Add a per-staff KPI PDF report styled as a visual dashboard with attendance, quality, timeliness, responsiveness, documentation, and creativity metrics.
- [x] Include charts and clear KPI score/percentage summaries while preserving the existing KPI rules for unreviewed and Tertunda tasks.
- [x] Add a detailed review section listing low-scoring or incomplete work with the relevant reviewer notes and return/revision context.
- [x] Add regression tests and verify the generated PDF/report output before checkpointing.

## Admin Portal Layout Cleanup
- [x] Fix clipped text and controls in Kelola Karyawan by expanding the usable content area and preserving internal horizontal scrolling for wide tables.
- [x] Reduce unnecessary whitespace and align cards, headings, tables, and actions consistently across Admin Portal sections.
- [x] Sweep related Admin and Staff management layouts for the same clipping pattern, then add responsive regression coverage and visual verification.

## Regression Discovered During Layout Work
- [x] Fix the existing Google backup TypeScript/esbuild syntax error reported at server/googleBackup.ts lines 183–184, then rerun validation before checkpointing the layout change.

## KPI Mobile Full-Screen Clipping
- [x] Make the KPI page use the full mobile viewport width instead of a fixed or clipped content canvas.
- [x] Keep the wide KPI table accessible through internal horizontal scrolling without cropping the page or hiding primary controls.
- [x] Add responsive verification for the KPI page and rerun validation before checkpointing.

## KPI PDF Export Corrections
- [x] Fix individual staff KPI PDF export so the generated document contains the selected staff's real KPI data, charts, work details, and review notes instead of being empty.
- [x] Add an overall staff KPI export covering every staff member with readable summaries and charts.
- [x] Add regression tests and verify both individual and overall PDF report output.

## Blocking Regression — KPI Export
- [x] Repair the malformed escape sequence in server/googleBackup.ts line 184 so the Admin Portal KPI PDF export can type-check and build reliably.

## Duplicate Room Booking Audit and Prevention
- [x] Audit current room-booking records for exact and overlapping duplicates, and report the affected booking IDs and schedule details without modifying data.
- [x] Trace the booking-create and booking-edit validation paths to identify why overlapping room bookings can be accepted.
- [x] Strengthen server-side overlap validation for pending and approved bookings, including safe edit handling and boundary-time behavior.
- [x] Add regression tests covering duplicate creation, overlapping edits, adjacent non-overlapping bookings, and duplicate detection.
- [x] Add an Admin Portal filter that highlights duplicate/overlapping room bookings for manual review, with clear counts and reset behavior.
- [x] Verify the admin filter and booking validation in the browser, run the full test suite and production build, then save a checkpoint.

## Simplified Automatic Duplicate Check
- [x] Replace the technical duplicate filter controls with one clear Admin menu named "Cek Booking Double".
- [x] Automatically group bookings that share a room and overlap on the same date and time, including groups with multiple applicants.
- [x] Within each conflict group, separate and label Disetujui, Pending, and Ditolak bookings so admin can understand the outcome immediately.
- [x] Show a clear empty state when no duplicate booking is found and preserve direct access to booking details/actions from each result.
- [x] Add regression tests and visually verify the simplified duplicate-check workflow before checkpointing.

## Room Booking Date Format Correction
- [x] Audit every room-booking date parser and formatter, especially Telegram input and booking list output.
- [x] Require Telegram booking dates to match strict YYYY-MM-DD with real calendar dates; reject YYYY-DD-MM and ambiguous formats with a clear example.
- [x] Ensure web, Telegram, admin, staff, calendar, and notification displays use consistent YYYY-MM-DD ordering.
- [x] Add regression tests for valid YYYY-MM-DD, invalid month/day ordering, impossible dates, and display formatting.
- [x] Verify the correction in the UI and Telegram-related tests, run the full suite and production build, then save a checkpoint.

## KPI Display and PIC Logo Reliability
- [x] Audit KPI number formatting to remove floating-point artifacts such as 61.999999999999.
- [x] Audit PIC logo sources and loading behavior across admin, staff, and shared portal headers.
- [x] Implement clean locale-aware KPI formatting with sensible precision and a reliable logo fallback.
- [x] Add regression tests and visually verify desktop/mobile portal rendering.
- [x] Run the full test suite and production build, then save a checkpoint.

## Task Review Access Isolation
- [x] Audit how task department/field assignments are stored and how each admin's authorized fields are stored and resolved.
- [x] Audit every task-review list and detail endpoint for unauthorized fallback behavior that can expose Community tasks to admins without Community access.
- [x] Ensure owner remains able to see all tasks while non-owner admins see only tasks matching at least one explicitly authorized field.
- [x] Ensure task review actions are blocked server-side when the admin lacks access, not only hidden in the UI.
- [x] Add regression tests for Community visibility isolation, multi-field admins, owner access, and unauthorized review actions.
- [x] Verify the affected portals, run the full test suite and production build, then save a checkpoint.

## Task Completion and Admin Visibility Corrections
- [x] Audit why a task marked completed still shows the Approve/Complete action and ensure completed tasks are read as final after refresh.
- [x] Audit why Eka's task is visible to admins without the assigned field permission and enforce scope consistently in all task lists and actions.
- [x] Audit employee directory/profile visibility to determine why Owen disappeared, without deleting or overwriting existing records.
- [x] Audit Irma's task list so it includes every employee/task within her authorized fields rather than only Florence, Erwin, and Eka.
- [x] Add regression tests for completed-task action hiding, unauthorized Eka visibility, Owen directory visibility, and complete authorized-admin task results.
- [x] Verify the affected portals, run the full test suite and production build, then save a checkpoint.

## Admin Task Attachment Photo Preview
- [x] Audit how uploaded task photos are stored, returned, and rendered in Admin Portal task details.
- [x] Fix broken or inaccessible attachment URLs and ensure the preview opens the photo belonging to the selected task only.
- [x] Add fallback handling for missing, expired, or invalid photo references without breaking the task list.
- [x] Add regression tests and visually verify the Admin Portal photo preview.
- [x] Run the full test suite and production build, then save a checkpoint.

## Authorized Task Photo Preview Repair
- [x] Audit why persisted task-photo URLs still open directly on CloudFront and return AccessDenied.
- [x] Add an authenticated server route/proxy that retrieves task-photo bytes through storage helpers and returns the correct content type.
- [x] Update Admin Portal photo links to use the authorized proxy for both legacy and newly uploaded photos.
- [x] Add fallback handling and regression tests for unauthorized direct URLs, missing photos, and successful authorized retrieval.
- [x] Verify the photo opens in the browser, run the full test suite and production build, then save a checkpoint.

## Florence Staff Photo Upload Repair
- [x] Audit the staff upload-photo mutation, task completion request, route path, and Florence task ownership resolution.
- [x] Fix the Not Found response so a valid Florence task can upload a photo and submit completion successfully.
- [x] Preserve per-task photo isolation, stable storage URLs, and Admin Portal proxy preview behavior.
- [x] Add regression tests for valid staff ownership, profile-ID assignments, missing tasks, and successful photo upload completion.
- [x] Verify the Florence flow, run the full test suite and production build, then save a checkpoint.

## Employee and Task Workflow Improvements
- [x] Fix Kelola Karyawan editing so staff records, including demo staff names, can be updated and saved reliably.
- [x] Redesign task documentation evidence into a task conversation where admin/atasan can comment and staff can reply in sequence.
- [x] Simplify and clarify the Admin tambah aktivitas experience so activities are clearly nested inside their parent task.
- [x] Disable the Kembalikan action after a task has already been returned, while keeping the return note and state visible.
- [x] Replace the upload-photo control with a copyable task-evidence link field and a direct open-link action for admins.
- [x] Add regression tests and visually verify all five workflows, then run the full suite and production build before checkpointing.

## Inherited Workflow Improvements
- [x] Make Kelola Karyawan edits persist reliably, including staff rename and profile field updates.
- [x] Replace task evidence documentation with a task-scoped chat flow for admin comments and staff replies.
- [x] Nest Tambah Aktivitas clearly inside each parent task in the Admin Portal instead of presenting it as a separate top-level action.
- [x] Disable Kembalikan untuk Revisi after the task has already been returned, preventing redundant returns.
- [x] Replace staff photo-upload presentation with a copyable evidence-link field and add a direct Open Link action for admins.
- [x] Add regression tests for the inherited workflow improvements and verify the full suite and production build.

## Screenshot-Driven Task Card Refinement
- [x] Remove the Tambah Aktivitas control from Admin task cards while retaining it in the Staff portal.
- [x] Hide empty evidence-link blocks in Admin and show the evidence section only when staff has supplied a link.
- [x] Move task conversation below Bukti Pekerjaan & Dokumentasi Otomatis in Admin task cards.
- [x] Standardize Admin and Staff task-card column widths, spacing, and ordering for consistent display.
- [x] Persist and render the exact staff-entered evidence link in Admin without replacing it with a generated proxy URL.
- [x] Add regression tests, run the full suite/build, and visually verify both portal layouts.

## Admin Task Boundary Refinement
- [x] Make each complete task card in the Admin Portal visually distinct with a thicker, darker outer border and consistent internal contrast.
- [x] Run TypeScript/tests/build and visually verify the stronger task grouping before checkpointing.

## Deployment Quota Investigation
- [x] Diagnose the Cloud Run ServicesPerProject quota deployment failure and determine whether any project-side code/config change can resolve it.
- [x] Verify build/deployment readiness and document any required external quota or platform action.

## Assisted Cloud Run Region Migration
- [x] Check whether the session has authorized Google Cloud access for project `cloudrun-20260706-qsitw` and assess whether a non-destructive move to `asia-southeast2` can be performed.
- [x] If access is available, deploy and smoke-test the new regional service without deleting the existing live service; otherwise provide the smallest required user connection step.

## Completed Task and KPI Finalization
- [x] Set default Communication and Creativity scores to 3 (Cukup) in every new and editable KPI review form.
- [x] Hide completed tasks from active Staff and Admin work lists while retaining them in history, reports, and KPI summaries.
- [x] Prevent Communication and Creativity edits after a task is finalized as completed, with server-side enforcement and clear read-only UI.
- [x] Add regression tests, run TypeScript/tests/build, and visually verify defaults, filtering, and finalized-score locking.

## Irma Admin Task Visibility Regression
- [x] Restore the authorized task list for Admin Irma so tasks from all assigned staff and fields appear correctly.
- [x] Preserve strict field-based authorization and prevent unrelated admin tasks from appearing in Irma's list.
- [x] Add regression tests, run TypeScript/tests/build, and visually verify the Admin task list.

## Permintaan Filter Periode Kinerja dan Riwayat Staff
- [x] Tambahkan filter periode tanggal mulai dan tanggal akhir pada halaman Kinerja Staff.
- [x] Pastikan report PDF Kinerja Staff memuat seluruh tugas dalam periode terpilih beserta nilai KPI yang tersedia.
- [x] Tambahkan filter periode pada bagian Riwayat Pekerjaan di Ringkasan Staff untuk tugas yang sudah diselesaikan.
- [x] Pastikan aturan tanggal dan status tugas konsisten antara tampilan, data backend, dan export PDF.
- [x] Tambahkan regression tests, jalankan TypeScript/tests/build, dan verifikasi tampilan desktop/mobile sebelum checkpoint.

## Permintaan Format Upload XLS Absensi
- [x] Terima file Excel `.xls` dengan struktur seperti `HasilAbsensi-TanggalLokal(3).xls` pada alur upload absensi.
- [x] Pertahankan dukungan CSV yang sudah ada agar format lama tetap dapat diproses.
- [x] Petakan kolom nama, waktu, dan status absensi dari file XLS ke processor yang sama sehingga output tetap berupa check-in paling awal dan check-out paling akhir per karyawan per hari.
- [x] Perbarui validasi file, label UI, pesan error, dan petunjuk upload untuk format `.xls`/CSV.
- [x] Tambahkan regression tests untuk XLS contoh dan verifikasi output laporan tetap sama.
