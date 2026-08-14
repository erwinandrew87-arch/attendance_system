import { useMemo, useRef, useState } from "react";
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

  const selectedPeriod = useMemo(
    () => ({
      startDate: toDateValue(dateRange?.from),
      endDate: toDateValue(dateRange?.to),
    }),
    [dateRange],
  );

  const handleFileSelect = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Silakan pilih file dengan format CSV.");
      return;
    }

    setSelectedFile(file);
    setIsProcessing(true);
    setResult(null);

    try {
      const content = await file.text();
      await processCSV.mutateAsync({
        csvContent: content,
        filename: file.name,
        ...selectedPeriod,
      });
    } catch {
      setIsProcessing(false);
      setSelectedFile(null);
      toast.error("Gagal membaca file CSV.");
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

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void handleFileSelect(file);
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (file) void handleFileSelect(file);
  };

  const handleDownload = (url: string, filename = "Laporan_Absensi.xlsx") => {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.target = "_blank";
    link.rel = "noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleReset = () => {
    setResult(null);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      <Card className="border-amber-200 bg-white/80 shadow-lg backdrop-blur-sm">
        <CardHeader className="pb-3">
          <div className="flex items-start gap-3">
            <CalendarDays className="mt-1 h-6 w-6 text-amber-700" />
            <div>
              <CardTitle className="text-xl text-slate-900">Pilih Periode Laporan</CardTitle>
              <p className="mt-1 text-sm text-slate-600">
                Periode ini digunakan untuk upload baru maupun memproses ulang dataset tersimpan.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start border-amber-200 bg-amber-50/50 text-left font-normal text-slate-800 hover:bg-amber-50 md:w-auto md:min-w-[320px]"
              >
                <CalendarDays className="mr-2 h-4 w-4 text-amber-700" />
                {formatPeriod(dateRange)}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="range"
                selected={dateRange}
                onSelect={setDateRange}
                numberOfMonths={2}
                initialFocus
              />
              <div className="border-t border-slate-200 p-3">
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-slate-600"
                  onClick={() => setDateRange(undefined)}
                >
                  Gunakan seluruh tanggal CSV
                </Button>
              </div>
            </PopoverContent>
          </Popover>
          <p className="mt-2 text-xs text-slate-500">
            {dateRange?.from && dateRange?.to
              ? `Filter aktif: ${toDateValue(dateRange.from)} sampai ${toDateValue(dateRange.to)} (inklusif).`
              : "Tanpa filter tanggal, sistem menggunakan seluruh periode yang ada di CSV."}
          </p>
        </CardContent>
      </Card>

      {!isProcessing && !result && !selectedFile && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative cursor-pointer rounded-lg border-2 border-dashed p-12 text-center transition-all duration-300 ${
            isDragging
              ? "border-amber-500 bg-amber-50"
              : "border-amber-300 bg-amber-50/30 hover:border-amber-400"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileInputChange}
            className="hidden"
          />
          <Upload className="mx-auto mb-4 h-12 w-12 text-amber-600" />
          <h3 className="mb-2 text-lg font-semibold text-slate-900">Unggah File CSV Absensi</h3>
          <p className="mb-6 text-sm text-slate-600">
            Tarik dan lepas file CSV di sini, atau pilih file dari perangkat Anda.
          </p>
          <Button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="bg-amber-600 text-white hover:bg-amber-700"
            disabled={isProcessing}
          >
            Pilih File CSV
          </Button>
          <p className="mt-4 text-xs text-slate-500">
            File mentah akan tersimpan agar dapat digunakan lagi tanpa upload ulang.
          </p>
        </div>
      )}

      {selectedFile && isProcessing && (
        <Card className="border-blue-200 bg-blue-50/90">
          <CardContent className="p-8">
            <div className="mb-6 flex items-start gap-4">
              <FileSpreadsheet className="mt-1 h-8 w-8 flex-shrink-0 text-blue-600" />
              <div className="min-w-0 flex-1">
                <h3 className="mb-2 text-lg font-semibold text-slate-900">File sedang diproses</h3>
                <div className="flex items-center justify-between rounded-lg bg-white p-3">
                  <span className="truncate text-sm text-slate-700">{selectedFile.name}</span>
                  <span className="ml-2 text-xs text-slate-500">{(selectedFile.size / 1024).toFixed(1)} KB</span>
                </div>
              </div>
            </div>
            <div className="py-4 text-center">
              <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
              <h3 className="mb-2 text-lg font-semibold text-slate-900">Menganalisis data absensi...</h3>
              <p className="text-sm text-slate-600">{formatPeriod(dateRange)}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {isProcessing && !selectedFile && (
        <Card className="border-blue-200 bg-blue-50/90">
          <CardContent className="p-8 text-center">
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
            <h3 className="text-lg font-semibold text-slate-900">Memproses dataset tersimpan...</h3>
            <p className="mt-2 text-sm text-slate-600">{formatPeriod(dateRange)}</p>
          </CardContent>
        </Card>
      )}

      {result?.success && (
        <Card className="border-green-200 bg-green-50/90">
          <CardContent className="p-8">
            <div className="flex items-start gap-4">
              <CheckCircle2 className="mt-1 h-8 w-8 flex-shrink-0 text-green-600" />
              <div className="min-w-0 flex-1">
                <h3 className="mb-4 text-lg font-semibold text-slate-900">Laporan Berhasil Diproses</h3>
                {result.summary && (
                  <div className="mb-6 space-y-3 rounded-lg bg-white p-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <span className="text-slate-600">Total Karyawan</span>
                      <span className="font-semibold text-slate-900">{result.summary.total_employees}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <span className="text-slate-600">Rentang Tanggal</span>
                      <span className="font-semibold text-slate-900">{result.summary.date_range_start} – {result.summary.date_range_end}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Total Hari</span>
                      <span className="font-semibold text-slate-900">{result.summary.total_days}</span>
                    </div>
                  </div>
                )}
                <Button
                  type="button"
                  onClick={() => handleDownload(result.downloadUrl)}
                  className="w-full bg-green-600 text-white hover:bg-green-700"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Unduh Laporan Excel
                </Button>
                <Button type="button" onClick={handleReset} variant="outline" className="mt-3 w-full">
                  Proses File Lain
                </Button>
              </div>
            </div>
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
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void handleReprocess(file.id)}
                        disabled={isProcessing}
                        className="flex-shrink-0 bg-amber-600 text-white hover:bg-amber-700"
                      >
                        <RefreshCw className="mr-1 h-3.5 w-3.5" />
                        Proses ulang
                      </Button>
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
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownload(report.downloadUrl, report.filename)}
                        className="flex-shrink-0 border-amber-200 text-amber-800 hover:bg-amber-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span className="sr-only">Unduh {report.filename}</span>
                      </Button>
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
