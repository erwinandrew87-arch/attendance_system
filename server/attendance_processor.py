"""
Attendance CSV Processor - Server-side Python CSV to formatted Excel generator.
"""

import io
from datetime import date
import pandas as pd
from openpyxl import Workbook
from openpyxl.styles import PatternFill, Font, Alignment, Border, Side


class AttendanceProcessor:
    PINK_FILL = PatternFill(start_color='FCE4EC', end_color='FCE4EC', fill_type='solid')
    BOLD_FONT = Font(bold=True, size=11)
    CENTER_ALIGN = Alignment(horizontal='center', vertical='center', wrap_text=True)
    THIN_BORDER = Border(
        left=Side(style='thin'), right=Side(style='thin'),
        top=Side(style='thin'), bottom=Side(style='thin')
    )

    def __init__(self, csv_data, start_date=None, end_date=None):
        if isinstance(csv_data, bytes):
            self.df = pd.read_csv(io.BytesIO(csv_data))
        else:
            self.df = pd.read_csv(csv_data)

        self.start_date = pd.to_datetime(start_date).date() if start_date else None
        self.end_date = pd.to_datetime(end_date).date() if end_date else None
        if self.start_date and self.end_date and self.start_date > self.end_date:
            raise ValueError('Tanggal awal tidak boleh lebih besar dari tanggal akhir')

        self._validate_data()
        self._prepare_data()

    def _validate_data(self):
        required_columns = ['Name', 'Time', 'Attendance Status']
        missing = [col for col in required_columns if col not in self.df.columns]
        if missing:
            raise ValueError(
                f"File CSV tidak memiliki kolom yang diperlukan: {', '.join(missing)}"
            )
        if len(self.df) == 0:
            raise ValueError('File CSV kosong atau tidak memiliki data')
        if self.df['Name'].isna().all() or self.df['Time'].isna().all():
            raise ValueError('Kolom Name atau Time kosong')

    def _prepare_data(self):
        self.df['Name'] = self.df['Name'].astype(str).str.strip().str.strip("'\"")
        self.df['Attendance Status'] = (
            self.df['Attendance Status'].astype(str).str.strip().str.strip("'\"")
        )
        self.df['Time'] = pd.to_datetime(self.df['Time'], errors='coerce')
        self.df = self.df.dropna(subset=['Time'])
        if len(self.df) == 0:
            raise ValueError('Tidak ada waktu absensi valid yang dapat diproses')

        self.df['Date'] = self.df['Time'].dt.date
        raw_min = self.df['Date'].min()
        raw_max = self.df['Date'].max()

        if self.start_date:
            self.df = self.df[self.df['Date'] >= self.start_date]
        if self.end_date:
            self.df = self.df[self.df['Date'] <= self.end_date]
        if len(self.df) == 0:
            raise ValueError('Tidak ada data absensi dalam rentang tanggal yang dipilih')

        self.names = sorted(self.df['Name'].unique())
        if not self.names:
            raise ValueError('Tidak ada data karyawan ditemukan')

        self.min_date = self.start_date or raw_min
        self.max_date = self.end_date or raw_max
        self.all_dates = pd.date_range(self.min_date, self.max_date).date

    def get_summary(self):
        return {
            'total_employees': len(self.names),
            'date_range_start': self.min_date.strftime('%d/%m/%Y'),
            'date_range_end': self.max_date.strftime('%d/%m/%Y'),
            'total_days': len(self.all_dates),
            'employees_list': self.names,
        }

    def _process_employee_data(self, name):
        person_df = self.df[self.df['Name'] == name].copy()
        status = person_df['Attendance Status'].str.lower()
        check_in_df = person_df[status.str.contains(r'check[- ]?in|in', na=False)]
        check_out_df = person_df[status.str.contains(r'check[- ]?out|out', na=False)]

        stats_dict = {}
        for date_val in self.all_dates:
            date_check_in = check_in_df[check_in_df['Date'] == date_val]
            date_check_out = check_out_df[check_out_df['Date'] == date_val]

            check_in_time = ''
            check_out_time = ''

            if len(date_check_in) > 0:
                earliest_check_in = date_check_in['Time'].min()
                check_in_time = earliest_check_in.strftime('%H:%M') if pd.notna(earliest_check_in) else ''

            if len(date_check_out) > 0:
                latest_check_out = date_check_out['Time'].max()
                check_out_time = latest_check_out.strftime('%H:%M') if pd.notna(latest_check_out) else ''

            if not check_out_time and len(person_df[person_df['Date'] == date_val]) > 0:
                latest_time = person_df[person_df['Date'] == date_val]['Time'].max()
                if check_in_time and latest_time.strftime('%H:%M') != check_in_time:
                    check_out_time = latest_time.strftime('%H:%M')

            if check_in_time == check_out_time:
                check_out_time = ''

            stats_dict[date_val] = {
                'CHECK_IN': check_in_time,
                'CHECK_OUT': check_out_time
            }

        processed_data = []
        for date_val in self.all_dates:
            processed_data.append({
                'TANGGAL': date_val.strftime('%d/%m/%Y'),
                'CHECK IN': stats_dict[date_val]['CHECK_IN'],
                'CHECK OUT': stats_dict[date_val]['CHECK_OUT']
            })
        return processed_data

    def generate_excel(self):
        wb = Workbook()
        wb.remove(wb.active)

        for name in self.names:
            employee_data = self._process_employee_data(name)
            sheet_name = name[:31]
            ws = wb.create_sheet(title=sheet_name)

            ws['A1'] = 'NAMA'
            ws['B1'] = name
            ws['A1'].font = self.BOLD_FONT
            ws['B1'].font = self.BOLD_FONT
            ws['B1'].fill = self.PINK_FILL

            ws['A2'] = 'TANGGAL'
            ws['B2'] = 'CHECK IN'
            ws['C2'] = 'CHECK OUT'

            for col in ['A2', 'B2', 'C2']:
                ws[col].fill = self.PINK_FILL
                ws[col].font = self.BOLD_FONT
                ws[col].alignment = self.CENTER_ALIGN
                ws[col].border = self.THIN_BORDER

            for row_idx, row_data in enumerate(employee_data, start=3):
                ws[f'A{row_idx}'] = row_data['TANGGAL']
                ws[f'B{row_idx}'] = row_data['CHECK IN']
                ws[f'C{row_idx}'] = row_data['CHECK OUT']

                for col in ['A', 'B', 'C']:
                    cell = ws[f'{col}{row_idx}']
                    cell.border = self.THIN_BORDER
                    if col in ['B', 'C']:
                        cell.alignment = self.CENTER_ALIGN

            ws.column_dimensions['A'].width = 15
            ws.column_dimensions['B'].width = 15
            ws.column_dimensions['C'].width = 15

        return wb

    def save_excel(self, filepath):
        wb = self.generate_excel()
        wb.save(filepath)
