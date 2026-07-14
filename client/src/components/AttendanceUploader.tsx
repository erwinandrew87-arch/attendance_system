import { useState, useRef } from 'react';
import { Upload, CheckCircle2, AlertCircle, Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';

interface ProcessingResult {
  success: boolean;
  downloadUrl: string;
  summary?: {
    total_employees: number;
    date_range_start: string;
    date_range_end: string;
    total_days: number;
  };
}

export default function AttendanceUploader() {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [result, setResult] = useState<ProcessingResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const processCSV = trpc.attendance.processCSV.useMutation({
    onSuccess: (data) => {
      setIsProcessing(false);
      setResult(data as ProcessingResult);
      toast.success('Laporan berhasil diproses!');
    },
    onError: (error) => {
      setIsProcessing(false);
      toast.error(`Gagal memproses: ${error.message}`);
    },
  });

  const handleFileSelect = async (file: File) => {
    if (!file.name.endsWith('.csv')) {
      toast.error('Silakan pilih file CSV');
      return;
    }

    setSelectedFile(file);
    setIsProcessing(true);
    setResult(null);

    try {
      const content = await file.text();
      await processCSV.mutateAsync({ csvContent: content });
    } catch (error) {
      setIsProcessing(false);
      setSelectedFile(null);
      toast.error('Gagal membaca file');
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
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleDownload = () => {
    if (result?.downloadUrl) {
      const link = document.createElement('a');
      link.href = result.downloadUrl;
      link.download = 'Laporan_Absensi.xlsx';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleReset = () => {
    setResult(null);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Upload Zone */}
      {!isProcessing && !result && !selectedFile && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            relative border-2 border-dashed rounded-lg p-12 text-center
            transition-all duration-300 cursor-pointer
            ${isDragging 
              ? 'border-amber-500 bg-amber-50' 
              : 'border-amber-300 bg-amber-50/30 hover:border-amber-400'
            }
          `}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileInputChange}
            className="hidden"
          />
          
          <Upload className="w-12 h-12 mx-auto mb-4 text-amber-600" />
          
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            Unggah File CSV Absensi
          </h3>
          <p className="text-sm text-slate-600 mb-6">
            Tarik dan lepas file CSV di sini, atau klik tombol di bawah
          </p>
          
          <Button
            onClick={() => fileInputRef.current?.click()}
            className="bg-amber-600 hover:bg-amber-700 text-white"
            disabled={isProcessing}
          >
            Pilih File CSV
          </Button>
        </div>
      )}

      {/* File Selected State */}
      {selectedFile && isProcessing && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                File Terpilih
              </h3>
              <div className="bg-white rounded-lg p-3 flex items-center justify-between">
                <span className="text-sm text-slate-700 truncate">
                  📄 {selectedFile.name}
                </span>
                <span className="text-xs text-slate-500 ml-2">
                  {(selectedFile.size / 1024).toFixed(1)} KB
                </span>
              </div>
            </div>
          </div>

          <div className="text-center py-8">
            <div className="inline-block">
              <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Memproses Data...
            </h3>
            <p className="text-sm text-slate-600">
              Sistem sedang menganalisis data absensi Anda
            </p>
          </div>
        </div>
      )}

      {/* Success State */}
      {result && result.success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-8">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-8 h-8 text-green-600 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                Laporan Berhasil Diproses!
              </h3>
              
              {result.summary && (
                <div className="bg-white rounded-lg p-4 mb-6 space-y-3">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-200">
                    <span className="text-slate-600">Total Karyawan:</span>
                    <span className="font-semibold text-slate-900">
                      {result.summary.total_employees}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-slate-200">
                    <span className="text-slate-600">Rentang Tanggal:</span>
                    <span className="font-semibold text-slate-900">
                      {result.summary.date_range_start} - {result.summary.date_range_end}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">Total Hari:</span>
                    <span className="font-semibold text-slate-900">
                      {result.summary.total_days}
                    </span>
                  </div>
                </div>
              )}
              
              <Button
                onClick={handleDownload}
                className="bg-green-600 hover:bg-green-700 text-white w-full"
              >
                <Download className="w-4 h-4 mr-2" />
                Unduh Laporan Excel
              </Button>
              
              <Button
                onClick={handleReset}
                variant="outline"
                className="w-full mt-3"
              >
                Proses File Lain
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Error State */}
      {result && !result.success && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-8">
          <div className="flex items-start gap-4">
            <AlertCircle className="w-8 h-8 text-red-600 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Gagal Memproses File
              </h3>
              <p className="text-sm text-slate-600 mb-4">
                Terjadi kesalahan saat memproses file CSV. Silakan periksa format file dan coba lagi.
              </p>
              <Button
                onClick={handleReset}
                variant="outline"
              >
                Coba Lagi
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
