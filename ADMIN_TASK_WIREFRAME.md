# Wireframe Portal Admin — Tugas Terpadu

## Tujuan

Halaman Tugas Admin menggunakan satu alur **Buat Tugas**. Atasan hanya memilih jenis tugas, yaitu **Sekali jalan** atau **Rutin**. Bagian form yang tidak relevan disembunyikan sehingga staff dan admin tidak perlu berpindah antara menu Tambah Tugas dan Tugas Rutin.

## Struktur Navigasi

```text
Portal Admin
├── Ringkasan
├── Chat
├── Manajemen
│   ├── Kelola Karyawan
│   └── Kelola Admin
├── Tugas
│   ├── Semua Tugas
│   ├── Buat Tugas
│   └── Kategori & Subkategori
├── Absensi & Kinerja
│   ├── Absensi Detail
│   ├── Laporan Kehadiran
│   ├── Kinerja Kehadiran
│   └── Persetujuan Cuti
├── Operasional
│   ├── Inventaris
│   ├── Pengajuan Barang
│   ├── Pemesanan Ruangan
│   ├── Kalender Bulanan
│   ├── Kode Akses Telegram
│   └── Backup Google Drive
└── Keluar dari portal
```

## Halaman Tugas

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Tugas                                      [+ Buat Tugas]             │
│ Kelola penugasan, review, dan kategori dalam satu ruang kerja.      │
├─────────────────────────────────────────────────────────────────────┤
│ [Semua Tugas] [Buat Tugas] [Kategori & Subkategori]                 │
├─────────────────────────────────────────────────────────────────────┤
│ Filter: [Karyawan] [Status] [Terlambat]          [List] [Grid]      │
├─────────────────────────────────────────────────────────────────────┤
│ Kartu tugas: staff · status · prioritas · deadline · nilai KPI       │
│              aksi Review / Kembalikan / Selesaikan                  │
└─────────────────────────────────────────────────────────────────────┘
```

## Form Buat Tugas

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Buat Tugas                                                          │
│ Pilih jenis tugas:  (●) Sekali jalan     (○) Rutin                 │
├─────────────────────────────────────────────────────────────────────┤
│ Ditujukan kepada [karyawan]                                        │
│ Nama tugas       [...............................................]  │
│ Deskripsi        [...............................................]  │
│ Kategori         [kategori]     Subkategori [subkategori]          │
│ Prioritas        [Tinggi/Sedang/Rendah]                            │
│                                                                     │
│ Jika Sekali jalan:                                                  │
│ Estimasi selesai [tanggal]                                         │
│                                                                     │
│ Jika Rutin:                                                         │
│ Frekuensi        [Harian/Mingguan/Bulanan]                         │
│ Detail           [hari atau tanggal pengulangan]                   │
│ Mulai            [tanggal]       Berakhir [opsional]               │
│                                                                     │
│                         [Batal] [Simpan & Kirim Tugas]             │
└─────────────────────────────────────────────────────────────────────┘
```

## Prinsip Perilaku

Pilihan **Sekali jalan** menampilkan satu tanggal estimasi selesai. Pilihan **Rutin** menampilkan frekuensi, detail hari atau tanggal, tanggal mulai, dan tanggal akhir opsional. Pemilihan kategori utama mengaktifkan daftar subkategori yang sesuai. Form mempertahankan daftar staff dan kategori yang sudah tersedia dari backend.

Menu lama **Tambah Tugas** dan **Tugas Rutin** diarahkan ke halaman **Buat Tugas** yang sama. Menu lama **Laporan Tugas** ditampilkan sebagai **Semua Tugas** agar lebih mudah dipahami tanpa mengubah alur review KPI yang sudah berjalan.

## Responsif

Pada layar desktop, filter dan tombol aksi tampil dalam satu baris. Pada layar mobile, tab, filter, dan form ditumpuk secara vertikal. Kartu review tetap dapat dibaca tanpa memaksa halaman menggunakan lebar tetap; tabel hanya memakai overflow horizontal pada bagian yang memang berbentuk tabel.
