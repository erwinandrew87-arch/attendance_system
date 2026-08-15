# Verifikasi Login Portal Staff

Pada 15 Agustus 2026, screenshot route `/staff` dan `/mockup/staff` sama-sama menampilkan form Portal Staff dengan field Kode Akses Staff. Guard kini menerima kedua route, sementara dashboard hanya dirender jika sessionStorage menandai kode telah diverifikasi dan sesi server memiliki role `user`.

Audit database menemukan kode yang diuji memang terdaftar sebagai access code pada profil Zakaria Immanuel, dengan status Aktif dan izin Inventaris nonaktif. Log network setelah percobaan login menunjukkan `auth.me` mengembalikan user Zakaria dan `attendance.getMyAttendance` mengembalikan `canManageInventory: false`, sehingga server-side login berhasil. Patch tambahan memakai hard navigation ke `/staff` setelah mutation sukses untuk memastikan cookie sesi baru tidak tertutup cache autentikasi lama.

Verifikasi otomatis: 5 test files, 13 tests passed; TypeScript check passed; production build passed.
