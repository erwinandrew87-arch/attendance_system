# Verifikasi Scroll Portal

Temuan 14 Agustus 2026:

- Container root Portal Admin sebelumnya memakai `overflow-hidden`, sehingga scroll vertikal halaman terkunci. Perubahan menjadi `overflow-x-hidden` mempertahankan pencegahan overflow horizontal tanpa mengunci tinggi halaman.
- Sidebar Admin dan Staff sekarang memakai `overflow-y-auto`, sehingga daftar menu dan tombol Keluar tetap dapat diakses ketika tinggi layar lebih pendek daripada isi sidebar.
- Portal Staff sebelumnya tidak memiliki tombol Keluar yang terlihat di sidebar. Tombol `Keluar dari portal` sekarang ditambahkan di bagian bawah sidebar dan memakai alur `auth.logout` lalu kembali ke `/`.
- Screenshot mobile full-page berhasil menampilkan seluruh konten halaman Admin dan Staff tanpa terpotong oleh root overflow.
- Screenshot desktop menunjukkan layout Admin dan Staff tetap tampil normal setelah perubahan.
- Validasi proyek: `pnpm check`, `pnpm test` (14 test lulus), dan `pnpm build` berhasil.

Catatan: pengecekan interaksi logout aktual melalui akun browser tidak dilakukan karena screenshot runner tidak menyediakan aksi klik; alur logout tetap memakai handler autentikasi yang sama dengan Portal Admin yang telah ada.
