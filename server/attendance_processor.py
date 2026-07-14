"""
Attendance CSV Processor - Converts raw attendance CSV to formatted Excel reports
"""

import io
import pandas as pd
from datetime import datetime
from openpyxl import Workbook
from openpyxl.styles import PatternFill, Font, Alignment, Border, Side
from openpyxl.utils import get_column_letter


class AttendanceProcessor:
    """Process raw attendance CSV data and generate formatted Excel reports"""
    
    PINK_FILL = PatternFill(start_color='FCE4EC', end_color='FCE4EC', fill_type='solid')
    BOLD_FONT = Font(bold=True, size=11)
    CENTER_ALIGN = Alignment(horizontal='center', vertical='center', wrap_text=True)
    THIN_BORDER = Border(
        left=Side(style='thin'),
        right=Side(style='thin'),
        top=Side(style='thin'),
        bottom=Side(style='thin')
    )
    
    def __init__(self, csv_data):
        """Initialize processor with CSV data (bytes or file path)"""
        if isinstance(csv_data, bytes):
            self.df = pd.read_csv(io.BytesIO(csv_data))
        else:
            self.df = pd.read_csv(csv_data)
        
        self._validate_data()
        self._prepare_data()
    
    def _validate_data(self):
        """Validate that required columns exist"""
        required_columns = ['Name', 'Time', 'Attendance Status']
        missing_columns = [col for col in required_columns if col not in self.df.columns]
        
        if missing_columns:
            raise ValueError(f"File CSV tidak memiliki kolom yang diperlukan: {', '.join(missing_columns)}")
        
        if len(self.df) == 0:
            raise ValueError("File CSV kosong atau tidak memiliki data")
        
        # Check for empty Name or Time columns
        if self.df['Name'].isna().all() or self.df['Time'].isna().all():
            raise ValueError("Kolom Name atau Time kosong")
    
    def _prepare_data(self):
        """Prepare and clean the data"""
        # Convert Time column to datetime
        try:
            self.df['Time'] = pd.to_datetime(self.df['Time'])
        except Exception as e:
            raise ValueError(f"Format waktu tidak valid: {str(e)}")
        
        self.df['Date'] = self.df['Time'].dt.date
        
        # Get all unique names and sort
        self.names = sorted(self.df['Name'].unique())
        
        if len(self.names) == 0:
            raise ValueError("Tidak ada data karyawan ditemukan")
        
        # Get date range
        self.min_date = self.df['Date'].min()
        self.max_date = self.df['Date'].max()
        
        # Create list of all dates in range
        self.all_dates = pd.date_range(start=self.min_date, end=self.max_date).date
    
    def get_summary(self):
        """Get processing summary"""
        return {
            'total_employees': len(self.names),
            'date_range_start': self.min_date.strftime('%d/%m/%Y'),
            'date_range_end': self.max_date.strftime('%d/%m/%Y'),
            'total_days': len(self.all_dates)
        }
    
    def _process_employee_data(self, name):
        """Process data for a single employee"""
        person_df = self.df[self.df['Name'] == name].copy()
        
        # Separate check-in and check-out records
        check_in_df = person_df[person_df['Attendance Status'].str.contains('Check-in', case=False, na=False)]
        check_out_df = person_df[person_df['Attendance Status'].str.contains('Check-out', case=False, na=False)]
        
        # Create stats dictionary for quick lookup
        stats_dict = {}
        
        # Process each date
        for date in self.all_dates:
            date_check_in = check_in_df[check_in_df['Date'] == date]
            date_check_out = check_out_df[check_out_df['Date'] == date]
            
            check_in_time = ''
            check_out_time = ''
            
            # Get earliest check-in
            if len(date_check_in) > 0:
                earliest_check_in = date_check_in['Time'].min()
                check_in_time = earliest_check_in.strftime('%H:%M') if pd.notna(earliest_check_in) else ''
            
            # Get latest check-out
            if len(date_check_out) > 0:
                latest_check_out = date_check_out['Time'].max()
                check_out_time = latest_check_out.strftime('%H:%M') if pd.notna(latest_check_out) else ''
            
            # Fallback: if no explicit check-out, use latest time from any record
            if not check_out_time and len(person_df[person_df['Date'] == date]) > 0:
                latest_time = person_df[person_df['Date'] == date]['Time'].max()
                if check_in_time and latest_time.strftime('%H:%M') != check_in_time:
                    check_out_time = latest_time.strftime('%H:%M')
            
            stats_dict[date] = {
                'CHECK_IN': check_in_time,
                'CHECK_OUT': check_out_time
            }
        
        # Build complete data for all dates
        processed_data = []
        for date in self.all_dates:
            row = {
                'TANGGAL': date.strftime('%d/%m/%Y'),
                'CHECK IN': stats_dict[date]['CHECK_IN'],
                'CHECK OUT': stats_dict[date]['CHECK_OUT']
            }
            processed_data.append(row)
        
        return processed_data
    
    def generate_excel(self):
        """Generate Excel file with all employee sheets"""
        wb = Workbook()
        wb.remove(wb.active)  # Remove default sheet
        
        for name in self.names:
            # Process employee data
            employee_data = self._process_employee_data(name)
            
            # Create sheet (limit name to 31 chars for Excel)
            sheet_name = name[:31]
            ws = wb.create_sheet(title=sheet_name)
            
            # Add header row with employee name
            ws['A1'] = 'NAMA'
            ws['B1'] = name
            
            ws['A1'].font = self.BOLD_FONT
            ws['B1'].font = self.BOLD_FONT
            ws['B1'].fill = self.PINK_FILL
            
            # Add table headers
            ws['A2'] = 'TANGGAL'
            ws['B2'] = 'CHECK IN'
            ws['C2'] = 'CHECK OUT'
            
            for col in ['A2', 'B2', 'C2']:
                ws[col].fill = self.PINK_FILL
                ws[col].font = self.BOLD_FONT
                ws[col].alignment = self.CENTER_ALIGN
                ws[col].border = self.THIN_BORDER
            
            # Add data rows
            for row_idx, row_data in enumerate(employee_data, start=3):
                ws[f'A{row_idx}'] = row_data['TANGGAL']
                ws[f'B{row_idx}'] = row_data['CHECK IN']
                ws[f'C{row_idx}'] = row_data['CHECK OUT']
                
                for col in ['A', 'B', 'C']:
                    cell = ws[f'{col}{row_idx}']
                    cell.border = self.THIN_BORDER
                    if col in ['B', 'C']:
                        cell.alignment = self.CENTER_ALIGN
            
            # Adjust column widths
            ws.column_dimensions['A'].width = 15
            ws.column_dimensions['B'].width = 15
            ws.column_dimensions['C'].width = 15
        
        return wb
    
    def save_excel(self, filepath):
        """Save Excel file to disk"""
        wb = self.generate_excel()
        wb.save(filepath)
    
    def get_excel_bytes(self):
        """Get Excel file as bytes"""
        wb = self.generate_excel()
        output = io.BytesIO()
        wb.save(output)
        output.seek(0)
        return output.getvalue()
