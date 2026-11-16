import { useState, useRef, useMemo } from "react";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  History,
  LogIn,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface ProcessingResult {
  success: boolean;
  downloadUrl: string;
  message?: string;
  summary?: {
    total_employees: number;
    date_range_start: string;
    date_range_end: string;
    total_days: number;
    calendar_days?: number;
    name_matching?: {
      directory_available: boolean;
      matched_count: number;
      ambiguous_count: number;
      unmatched_count: number;
      matched: Array<{ csvName: string; personName?: string; status: string; score: number }>;
      ambiguous: Array<{ csvName: string; status: string; score: number; candidates: Array<{ personId?: string; personName: string; score: number }> }>;
      unmatched: Array<{ csvName: string; status: string; score: number; candidates: Array<{ personId?: string; personName: string; score: number }> }>;
    };
  };
}

function toDateValue(value: Date | undefined) {
  return value ? format(value, "yyyy-MM-dd") : undefined;
}

function formatPeriod(range: DateRange | undefined) {
  if (!range?.from) return "Semua tanggal dalam CSV";
  const start = format(range.from, "dd MMM yyyy");
  if (!range.to) return `Mulai ${start}`;
  return `${start} – ${format(range.to, "dd MMM yyyy")}`;
}

export default function AttendanceUploader() {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [result, setResult] = useState<ProcessingResult | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { user, loading: authLoading } = useAuth();
  const utils = trpc.useUtils();
  const reportsQuery = trpc.attendance.getReports.useQuery(undefined, {
    enabled: Boolean(user),
    staleTime: 30_000,
  });
  const filesQuery = trpc.attendance.getUploadedFiles.useQuery(undefined, {
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const refreshStoredData = () => {
    void utils.attendance.getReports.invalidate();
    void utils.attendance.getUploadedFiles.invalidate();
  };

  const processCSV = trpc.attendance.processCSV.useMutation({
    onSuccess: (data) => {
      setIsProcessing(false);
      setResult(data as ProcessingResult);
      refreshStoredData();
      toast.success("Laporan berhasil diproses dan riwayat diperbarui.");
    },
    onError: (error) => {
      setIsProcessing(false);
      toast.error(`Gagal memproses: ${error.message}`);
    },
  });

  const reprocessStoredCSV = trpc.attendance.reprocessStoredCSV.useMutation({
    onSuccess: (data) => {
      setIsProcessing(false);
      setResult(data as ProcessingResult);
      refreshStoredData();
      toast.success("Dataset berhasil diproses ulang dengan periode baru.");
    },
    onError: (error) => {
      setIsProcessing(false);
      toast.error(`Gagal memproses ulang: ${error.message}`);
    },
  });

  const deleteReport = trpc.attendance.deleteReport.useMutation({
    onSuccess: () => {
      refreshStoredData();
      toast.success("Riwayat laporan berhasil dihapus.");
    },
    onError: (error) => {
      toast.error(`Gagal menghapus riwayat: ${error.message}`);
    },
  });

  const deleteDataset = trpc.attendance.deleteAttendanceDataset.useMutation({
    onSuccess: () => {
      refreshStoredData();
      toast.success("Dataset absensi tersimpan berhasil dihapus.");
    },
    onError: (error) => {
      toast.error(`Gagal menghapus dataset: ${error.message}`);
    },
  });

  const handleDeleteReport = async (report: { id: number; filename: string }) => {
    const confirmed = window.confirm(
      `Hapus riwayat laporan "${report.filename}"? File CSV sumber dan dataset tersimpan tetap aman.`,
    );
    if (!confirmed) return;

    try {
      await deleteReport.mutateAsync({ reportId: report.id });
    } catch {
      // Error sudah ditampilkan oleh onError mutation.
    }
  };

  const handleDeleteDataset = async (file: { id: number; filename: string }) => {
    const confirmed = window.confirm(
      `Hapus dataset tersimpan "${file.filename}"?\n\nCatatan: Riwayat laporan yang sudah dibuat tetap ada, tetapi dataset absensi ini tidak dapat diproses ulang setelah dihapus.`,
    );
    if (!confirmed) return;

    try {
      await deleteDataset.mutateAsync({ fileId: file.id });
    } catch {
      // Error sudah ditampilkan oleh onError mutation.
    }
  };

  const selectedPeriod = useMemo(
    () => ({
      startDate: toDateValue(dateRange?.from),
      endDate: toDateValue(dateRange?.to),
    }),
    [dateRange],
  );

  const handleFileSelect = async (file: File) => {
    const filename = file.name.toLowerCase();
    const isCsv = filename.endsWith(".csv");
    const isWorkbook = filename.endsWith(".xls") || filename.endsWith(".xlsx");
    if (!isCsv && !isWorkbook) {
      toast.error("Silakan pilih file CSV, XLS, atau XLSX.");
      return;
    }

    setSelectedFile(file);
    setIsProcessing(true);
    setResult(null);

    try {
      let content: string;
      let contentEncoding: "utf8" | "base64" = "utf8";
      if (isWorkbook) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = "";
        const chunkSize = 0x8000;
        for (let offset = 0; offset < bytes.length; offset += chunkSize) {
          binary += String.fromCharCode(...Array.from(bytes.subarray(offset, offset + chunkSize)));
        }
        content = btoa(binary);
        contentEncoding = "base64";
      } else {
        content = await file.text();
      }

      await processCSV.mutateAsync({
        csvContent: content,
        contentEncoding,
        filename: file.name,
        ...selectedPeriod,
      });
    } catch {
      setIsProcessing(false);
      setSelectedFile(null);
      toast.error(`Gagal membaca file ${isWorkbook ? "Excel" : "CSV"}.`);
    }
  };

  const handleReprocess = async (fileId: number) => {
    setIsProcessing(true);
    setResult(null);
    try {
      await reprocessStoredCSV.mutateAsync({
        fileId,
        ...selectedPeriod,
      });
    } catch {
      setIsProcessing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileSelect(file);
    }
  };

  const handleDownload = (url: string, filename: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleReset = () => {
    setSelectedFile(null);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-8">
      <Card className="border-amber-200/80 bg-white/90 shadow-xl backdrop-blur-md">
        <CardHeader className="border-b border-amber-100/60 pb-4">
          <CardTitle className="flex items-center gap-2 text-xl text-slate-900">
            <FileSpreadsheet className="h-6 w-6 text-amber-700" />
            Upload & Proses Data Absensi
          </CardTitle>
          <p className="text-sm text-slate-500">
            Unggah file CSV atau Excel (.xls/.xlsx) dari mesin absensi. Sistem otomatis mengekstrak check-in paling awal dan check-out paling akhir per karyawan ke format laporan Excel yang sama.
          </p>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-amber-100 bg-amber-50/40 p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-100 p-2.5 text-amber-800">
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-800">Filter Periode Laporan (Opsional)</p>
                <p className="text-xs text-slate-500">{formatPeriod(dateRange)}</p>
              </div>
            </div>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="border-amber-200 bg-white text-slate-700 hover:bg-amber-50">
                  {dateRange?.from ? formatPeriod(dateRange) : "Pilih Rentang Tanggal"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="range"
                  selected={dateRange}
                  onSelect={setDateRange}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-all ${
              isDragging
                ? "border-amber-600 bg-amber-50/80"
                : "border-amber-200 bg-amber-50/20 hover:border-amber-400 hover:bg-amber-50/40"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xls,.xlsx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileSelect(file);
              }}
            />
            <div className="rounded-2xl bg-white p-4 shadow-sm border border-amber-100 text-amber-700 transition group-hover:scale-105">
              <Upload className="h-8 w-8" />
            </div>
            <p className="mt-4 text-base font-medium text-slate-800">
              {isProcessing ? "Memproses file absensi dan menyusun Excel..." : "Klik untuk pilih file CSV/XLS atau seret ke sini"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Mendukung .csv, .xls, dan .xlsx. Untuk format Excel per-tab, gunakan kolom Tanggal, Check-in, dan Check-out.
            </p>
            {selectedFile && !isProcessing && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-amber-800 border border-amber-200">
                <span>File terpilih: {selectedFile.name}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {result && result.success && (
        <Card className="border-emerald-200 bg-emerald-50/80 shadow-lg backdrop-blur-sm">
          <CardContent className="p-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-emerald-600 p-3 text-white shadow-md">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-slate-900">Laporan Absensi Berhasil Dibuat</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Berhasil memproses <span className="font-semibold text-slate-900">{result.summary?.total_employees ?? 0} karyawan</span> untuk rentang {result.summary?.date_range_start} sampai {result.summary?.date_range_end}.
                  </p>
                  {result.summary && (
                    <p className="mt-1 text-sm text-slate-600">
                      {result.summary.total_days} hari kerja (Senin–Jumat){result.summary.calendar_days !== undefined ? ` dari ${result.summary.calendar_days} hari kalender` : ""}. Rekap Excel: Disiplin = tepat waktu ÷ hari kerja; akhir pekan tidak dihitung.
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  onClick={() => handleDownload(result.downloadUrl, "Laporan_Absensi_Final.xlsx")}
                  className="bg-[#17233d] text-white hover:bg-[#223252] shadow-md"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Unduh File Excel
                </Button>
                <Button type="button" onClick={handleReset} variant="outline" className="border-emerald-300 bg-white hover:bg-emerald-100">
                  Proses File Lain
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {result?.success && result.summary?.name_matching && (
        <Card className="border-amber-200 bg-white/90 shadow-lg">
          <CardHeader className="border-b border-amber-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
              <AlertCircle className="h-5 w-5 text-amber-700" />
              Hasil Pencocokan Nama Staff
            </CardTitle>
            <p className="text-sm text-slate-500">
              Sistem mencocokkan nama CSV dengan daftar staff aktif. Nama yang ambigu atau belum ditemukan tidak dipindahkan otomatis ke staff lain.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 p-6">
            {!result.summary.name_matching.directory_available ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                Daftar staff belum tersedia, sehingga pencocokan profil belum dijalankan. Rekap tetap dibuat berdasarkan nama yang tertulis di CSV.
              </div>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">Cocok</p>
                    <p className="mt-1 text-2xl font-semibold text-emerald-900">{result.summary.name_matching.matched_count}</p>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-amber-700">Perlu Review</p>
                    <p className="mt-1 text-2xl font-semibold text-amber-900">{result.summary.name_matching.ambiguous_count}</p>
                  </div>
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-red-700">Belum Cocok</p>
                    <p className="mt-1 text-2xl font-semibold text-red-900">{result.summary.name_matching.unmatched_count}</p>
                  </div>
                </div>
                {(result.summary.name_matching.ambiguous.length > 0 || result.summary.name_matching.unmatched.length > 0) && (
                  <div className="space-y-2 rounded-xl border border-red-100 bg-red-50/60 p-4 text-sm">
                    <p className="font-semibold text-red-900">Nama yang perlu diperiksa</p>
                    {result.summary.name_matching.ambiguous.map((match) => (
                      <p key={`ambiguous-${match.csvName}`} className="text-red-800">
                        <span className="font-medium">{match.csvName}</span> — ambigu: {match.candidates.map((candidate) => candidate.personName).join(", ") || "lebih dari satu kemungkinan"}
                      </p>
                    ))}
                    {result.summary.name_matching.unmatched.map((match) => (
                      <p key={`unmatched-${match.csvName}`} className="text-red-800">
                        <span className="font-medium">{match.csvName}</span> — belum ditemukan di daftar staff
                      </p>
                    ))}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {result && !result.success && (
        <Card className="border-red-200 bg-red-50/90">
          <CardContent className="p-8">
            <div className="flex items-start gap-4">
              <AlertCircle className="mt-1 h-8 w-8 flex-shrink-0 text-red-600" />
              <div>
                <h3 className="mb-2 text-lg font-semibold text-slate-900">Gagal Memproses File</h3>
                <p className="mb-4 text-sm text-slate-600">Periksa format CSV dan periode yang dipilih, lalu coba lagi.</p>
                <Button type="button" onClick={handleReset} variant="outline">Coba Lagi</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-amber-200 bg-white/80 shadow-md backdrop-blur-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
              <Database className="h-5 w-5 text-amber-700" />
              Dataset Tersimpan
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!user && !authLoading ? (
              <div className="rounded-lg bg-amber-50 p-4 text-center">
                <p className="text-sm text-slate-600">Masuk untuk menyimpan dan memproses ulang dataset CSV.</p>
                <Button type="button" onClick={() => startLogin()} className="mt-3 bg-slate-900 text-white hover:bg-slate-800">
                  <LogIn className="mr-2 h-4 w-4" />
                  Masuk untuk menyimpan
                </Button>
              </div>
            ) : filesQuery.isLoading || authLoading ? (
              <p className="text-sm text-slate-500">Memuat dataset tersimpan...</p>
            ) : filesQuery.data?.length ? (
              <div className="space-y-3">
                {filesQuery.data.map((file) => (
                  <div key={file.id} className="rounded-lg border border-amber-100 bg-amber-50/40 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{file.filename}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {file.minDate || "Tanggal awal tidak diketahui"} – {file.maxDate || "Tanggal akhir tidak diketahui"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void handleReprocess(file.id)}
                          disabled={isProcessing}
                          className="bg-amber-600 text-white hover:bg-amber-700"
                        >
                          <RefreshCw className="mr-1 h-3.5 w-3.5" />
                          Proses ulang
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void handleDeleteDataset(file)}
                          disabled={deleteDataset.isPending}
                          className="border-rose-200 text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">Periode aktif: {formatPeriod(dateRange)}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Belum ada dataset tersimpan. Unggah CSV pertama Anda di atas.</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-white/80 shadow-md backdrop-blur-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
              <History className="h-5 w-5 text-amber-700" />
              Riwayat Laporan
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!user && !authLoading ? (
              <div className="rounded-lg bg-slate-50 p-4 text-center">
                <p className="text-sm text-slate-600">Masuk untuk melihat riwayat laporan yang pernah dibuat.</p>
                <Button type="button" onClick={() => startLogin()} variant="outline" className="mt-3 border-slate-300">
                  <LogIn className="mr-2 h-4 w-4" />
                  Masuk untuk melihat riwayat
                </Button>
              </div>
            ) : reportsQuery.isLoading || authLoading ? (
              <p className="text-sm text-slate-500">Memuat riwayat laporan...</p>
            ) : reportsQuery.data?.length ? (
              <div className="space-y-3">
                {reportsQuery.data.map((report) => (
                  <div key={report.id} className="rounded-lg border border-slate-200 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{report.filename}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {report.startDate} – {report.endDate} · {report.employeeCount} karyawan
                        </p>
                      </div>
                      <div className="flex flex-shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownload(report.downloadUrl, report.filename)}
                          className="border-amber-200 text-amber-800 hover:bg-amber-50"
                          title={`Unduh ${report.filename}`}
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span className="sr-only">Unduh {report.filename}</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void handleDeleteReport(report)}
                          disabled={deleteReport.isPending}
                          className="border-red-200 text-red-700 hover:bg-red-50"
                          title={`Hapus riwayat ${report.filename}`}
                          aria-label={`Hapus riwayat ${report.filename}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span className="sr-only">Hapus riwayat {report.filename}</span>
                        </Button>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      Dibuat {new Date(report.createdAt).toLocaleString("id-ID")}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Belum ada laporan. Hasil proses akan muncul di sini.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
