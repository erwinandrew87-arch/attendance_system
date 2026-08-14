import * as XLSX from 'xlsx';
import { parse } from 'csv-parse/sync';

export class AttendanceProcessor {
  private csvContent: string | Buffer;
  private startDate?: string;
  private endDate?: string;
  private records: any[] = [];
  private employees: string[] = [];
  private minDate: string = '';
  private maxDate: string = '';
  private dateRange: string[] = [];

  constructor(csvContent: string | Buffer, startDate?: string, endDate?: string) {
    this.csvContent = csvContent;
    this.startDate = startDate;
    this.endDate = endDate;
    this.parseAndClean();
  }

  private parseAndClean() {
    const rawText = typeof this.csvContent === 'string' 
      ? this.csvContent 
      : this.csvContent.toString('utf-8');

    const records = parse(rawText, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    });

    if (!records || records.length === 0) {
      throw new Error("File CSV kosong atau tidak memiliki data");
    }

    // Clean column keys
    const cleanedRecords = records.map((row: any) => {
      const newRow: any = {};
      for (const key of Object.keys(row)) {
        const cleanKey = key.replace(/^['"\s]+|['"\s]+$/g, '');
        newRow[cleanKey] = row[key];
      }
      return newRow;
    });

    const sample = cleanedRecords[0];
    const nameKey = Object.keys(sample).find(k => k.toLowerCase().includes('name') || k.toLowerCase().includes('nama'));
    const timeKey = Object.keys(sample).find(k => k.toLowerCase().includes('time') || k.toLowerCase().includes('waktu') || k.toLowerCase().includes('tanggal'));
    const statusKey = Object.keys(sample).find(k => k.toLowerCase().includes('status'));

    if (!nameKey || !timeKey) {
      throw new Error(`Kolom Nama atau Waktu tidak ditemukan di CSV. Kolom tersedia: ${Object.keys(sample).join(', ')}`);
    }

    // Process and filter records
    const parsed: any[] = [];
    let minD = '9999-12-31';
    let maxD = '0000-01-01';

    for (const row of cleanedRecords) {
      const name = String(row[nameKey] || '').replace(/^['"\s]+|['"\s]+$/g, '');
      const rawTime = String(row[timeKey] || '').replace(/^['"\s]+|['"\s]+$/g, '');
      const status = statusKey ? String(row[statusKey] || '').replace(/^['"\s]+|['"\s]+$/g, '').toLowerCase() : '';

      if (!name || !rawTime) continue;

      const dt = new Date(rawTime);
      if (isNaN(dt.getTime())) continue;

      const dateStr = dt.toISOString().split('T')[0];
      const timeStr = dt.toTimeString().substring(0, 5); // HH:MM

      if (dateStr < minD) minD = dateStr;
      if (dateStr > maxD) maxD = dateStr;

      parsed.push({
        name,
        date: dateStr,
        time: timeStr,
        fullTime: dt,
        status,
      });
    }

    if (parsed.length === 0) {
      throw new Error("Tidak ada data absensi valid yang dapat diproses");
    }

    // Apply date range filter if provided
    let filtered = parsed;
    if (this.startDate) {
      filtered = filtered.filter(r => r.date >= this.startDate!);
    }
    if (this.endDate) {
      filtered = filtered.filter(r => r.date <= this.endDate!);
    }

    if (filtered.length === 0) {
      throw new Error(`Tidak ada data absensi dalam rentang tanggal ${this.startDate || minD} s/d ${this.endDate || maxD}`);
    }

    this.records = filtered;
    this.minDate = this.startDate || minD;
    this.maxDate = this.endDate || maxD;

    // Generate date range array
    this.dateRange = [];
    let curr = new Date(this.minDate);
    const end = new Date(this.maxDate);
    while (curr <= end) {
      this.dateRange.push(curr.toISOString().split('T')[0]);
      curr.setDate(curr.getDate() + 1);
    }

    const nameSet = new Set(filtered.map(r => r.name));
    this.employees = Array.from(nameSet).sort();
  }

  public get_summary() {
    return {
      total_employees: this.employees.length,
      date_range_start: this.formatDateID(this.minDate),
      date_range_end: this.formatDateID(this.maxDate),
      total_days: this.dateRange.length,
      employees_list: this.employees,
    };
  }

  private formatDateID(dateStr: string): string {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  }

  public save_excel(outputPath: string) {
    const wb = XLSX.utils.book_new();

    for (const employee of this.employees) {
      const empRecords = this.records.filter(r => r.name === employee);
      const sheetData: any[] = [];

      // Row 1: TANGGAL and Employee Name
      sheetData.push(["TANGGAL", employee.toUpperCase(), ""]);
      // Row 2: Table headers
      sheetData.push(["TANGGAL", "CHECK IN", "CHECK OUT"]);

      for (const dateStr of this.dateRange) {
        const dayRows = empRecords.filter(r => r.date === dateStr);
        let checkIn = "";
        let checkOut = "";

        if (dayRows.length > 0) {
          dayRows.sort((a, b) => a.fullTime.getTime() - b.fullTime.getTime());

          // Check-in lookup
          const checkinRows = dayRows.filter(r => r.status.includes('check-in') || r.status.includes('check in') || r.status.includes('in'));
          if (checkinRows.length > 0) {
            checkIn = checkinRows[0].time;
          } else {
            checkIn = dayRows[0].time;
          }

          // Check-out lookup
          const checkoutRows = dayRows.filter(r => r.status.includes('check-out') || r.status.includes('check out') || r.status.includes('out'));
          if (checkoutRows.length > 0) {
            checkOut = checkoutRows[checkoutRows.length - 1].time;
          } else if (dayRows.length > 1) {
            checkOut = dayRows[dayRows.length - 1].time;
          }

          if (checkIn === checkOut) {
            checkOut = "";
          }
        }

        sheetData.push([
          this.formatDateID(dateStr),
          checkIn,
          checkOut,
        ]);
      }

      const ws = XLSX.utils.aoa_to_sheet(sheetData);

      // Apply styling and column widths
      ws['!cols'] = [{ wch: 16 }, { wch: 16 }, { wch: 16 }];

      // Sheet name max 31 chars
      const safeSheetName = employee.replace(/[:\\/?*\[\]]/g, '_').substring(0, 31);
      XLSX.utils.book_append_sheet(wb, ws, safeSheetName);
    }

    XLSX.writeFile(wb, outputPath);
  }
}
