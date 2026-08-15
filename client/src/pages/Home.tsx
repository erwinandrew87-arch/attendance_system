import { useState } from "react";
import { Link } from "wouter";
import SacredGeometryBackground from "@/components/SacredGeometryBackground";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShieldCheck, UserCheck, FileSpreadsheet, ClipboardList, CalendarCheck2, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#fffdf8]">
      {/* Sacred Geometry Background */}
      <SacredGeometryBackground />

      {/* Content */}
      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Header */}
        <header className="px-6 py-8 text-center lg:py-12">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-200/80 bg-white/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-amber-800 shadow-sm backdrop-blur-sm">
            Sistem Terintegrasi Absensi & Manajemen Operasional
          </div>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
            Manajemen Kehadiran & Operasional Cabang
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base text-amber-800/80 sm:text-lg">
            Pilih portal akses di bawah untuk masuk ke sistem sesuai dengan peran Anda (Admin/HR atau Staff).
          </p>
        </header>

        {/* Main Selection Cards */}
        <main className="flex-1 px-4 pb-16 sm:px-8">
          {/* Public Room Booking Banner */}
          <div className="mx-auto mb-8 max-w-4xl rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-white to-blue-50 p-6 shadow-md backdrop-blur-md">
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div>
                <span className="inline-block rounded-full bg-amber-600 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">
                  Layanan Publik
                </span>
                <h2 className="mt-2 text-xl font-bold text-slate-900">Peminjaman / Pemesanan Ruangan Gereja</h2>
                <p className="text-sm text-slate-600">
                  Ajukan peminjaman ruangan di cabang Puri, HOB, dan LOT. Periksa status booking dengan kode Anda.
                </p>
              </div>
              <div className="flex shrink-0 gap-3">
                <Link href="/rooms/book">
                  <Button className="bg-amber-600 font-medium text-white hover:bg-amber-700">
                    Pesan Ruangan
                  </Button>
                </Link>
                <Link href="/rooms/check">
                  <Button variant="outline" className="border-amber-300 bg-white text-slate-800 hover:bg-amber-50">
                    Cek Status Booking
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
            {/* Admin / HR Portal Card */}
            <Card className="group relative overflow-hidden border-amber-200 bg-white/85 shadow-lg backdrop-blur-md transition-all duration-300 hover:border-amber-400 hover:shadow-xl">
              <div className="absolute top-0 right-0 h-32 w-32 translate-x-8 translate-y--8 rounded-full bg-amber-100/50 transition-transform group-hover:scale-125" />
              <CardHeader className="relative pb-4">
                <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#17233d] text-amber-200 shadow-md">
                  <ShieldCheck className="h-7 w-7" />
                </div>
                <CardTitle className="text-2xl font-bold text-slate-950">Portal Admin & HR</CardTitle>
                <p className="text-sm text-slate-500">Kelola absensi CSV, persetujuan barang, cuti, dan performa karyawan.</p>
              </CardHeader>
              <CardContent className="relative space-y-4 pt-2">
                <ul className="space-y-2.5 text-sm text-slate-700">
                  <li className="flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4 text-amber-600" />
                    <span>Upload & Proses CSV Absensi (Format Excel Karyawan)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-amber-600" />
                    <span>Persetujuan Permintaan Barang Operasional (Puri & HOB)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CalendarCheck2 className="h-4 w-4 text-amber-600" />
                    <span>Persetujuan Cuti & Pemantauan Performa Kehadiran</span>
                  </li>
                </ul>
                <div className="pt-4">
                  <Link href="/mockup/admin">
                    <Button className="w-full bg-[#17233d] py-6 text-base font-medium text-white shadow-md hover:bg-[#223252]">
                      <span>Masuk ke Portal Admin</span>
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Staff Portal Card */}
            <Card className="group relative overflow-hidden border-amber-200 bg-white/85 shadow-lg backdrop-blur-md transition-all duration-300 hover:border-amber-400 hover:shadow-xl">
              <div className="absolute top-0 right-0 h-32 w-32 translate-x-8 translate-y--8 rounded-full bg-blue-100/40 transition-transform group-hover:scale-125" />
              <CardHeader className="relative pb-4">
                <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-600 text-white shadow-md">
                  <UserCheck className="h-7 w-7" />
                </div>
                <CardTitle className="text-2xl font-bold text-slate-950">Portal Staff</CardTitle>
                <p className="text-sm text-slate-500">Cek absensi harian, sisa cuti, dan ajukan kebutuhan operasional.</p>
              </CardHeader>
              <CardContent className="relative space-y-4 pt-2">
                <ul className="space-y-2.5 text-sm text-slate-700">
                  <li className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-amber-600" />
                    <span>Login Mudah dengan Kode Akses Karyawan</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CalendarCheck2 className="h-4 w-4 text-amber-600" />
                    <span>Cek Absensi Harian & Saldo Cuti Tahunan</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-amber-600" />
                    <span>Pengajuan Barang (Puri/HOB/LOT) & Pengajuan Cuti</span>
                  </li>
                </ul>
                <div className="pt-4">
                  <Link href="/mockup/staff">
                    <Button variant="outline" className="w-full border-amber-300 bg-white py-6 text-base font-medium text-slate-900 shadow-sm hover:bg-amber-50">
                      <span>Masuk ke Portal Staff</span>
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-amber-200/60 bg-white/50 py-6 text-center text-xs text-slate-500 backdrop-blur-sm">
          <p>Sistem Absensi Karyawan & Manajemen Operasional Cabang © 2026 — Presisi & Kredibilitas</p>
        </footer>
      </div>
    </div>
  );
}
