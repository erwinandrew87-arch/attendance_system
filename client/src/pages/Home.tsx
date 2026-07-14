import SacredGeometryBackground from '@/components/SacredGeometryBackground';
import AttendanceUploader from '@/components/AttendanceUploader';

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Sacred Geometry Background */}
      <SacredGeometryBackground />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <header className="pt-16 pb-12 text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-slate-900 mb-4 tracking-tight">
            Sistem Absensi
          </h1>
          <p className="text-xl text-amber-700 font-light tracking-wide">
            Proses Data Absensi dengan Presisi Matematis
          </p>
        </header>

        {/* Main Content */}
        <main className="flex-1 flex items-center justify-center px-4 pb-16">
          <div className="w-full max-w-3xl">
            {/* Description Card */}
            <div className="bg-white/70 backdrop-blur-sm rounded-lg shadow-lg p-8 mb-12 border border-amber-100">
              <div className="space-y-4 text-slate-700">
                <p className="text-base leading-relaxed">
                  Unggah file CSV data absensi mentah Anda dan sistem kami akan secara otomatis mengekstrak waktu masuk paling awal dan waktu keluar paling akhir untuk setiap karyawan, kemudian menghasilkan laporan Excel yang terformat dengan sempurna.
                </p>
                <div className="grid md:grid-cols-3 gap-4 pt-4">
                  <div className="text-center p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg">
                    <div className="text-2xl font-bold text-amber-700 mb-2">📊</div>
                    <p className="text-sm font-medium text-slate-700">Data Terstruktur</p>
                  </div>
                  <div className="text-center p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg">
                    <div className="text-2xl font-bold text-amber-700 mb-2">⚙️</div>
                    <p className="text-sm font-medium text-slate-700">Proses Otomatis</p>
                  </div>
                  <div className="text-center p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg">
                    <div className="text-2xl font-bold text-amber-700 mb-2">📈</div>
                    <p className="text-sm font-medium text-slate-700">Laporan Profesional</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Uploader Component */}
            <AttendanceUploader />
          </div>
        </main>

        {/* Footer */}
        <footer className="text-center py-8 text-sm text-slate-600">
          <p>Sistem Absensi Karyawan © 2026 — Dibangun dengan Presisi</p>
        </footer>
      </div>
    </div>
  );
}
