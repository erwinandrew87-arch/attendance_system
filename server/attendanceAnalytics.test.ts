import {describe, expect, it} from 'vitest';
import ExcelJS from 'exceljs';
import {attendanceRowsFromWorkbook, buildAttendanceAnalytics} from './attendanceAnalytics';

const directory=[{personName:'Erwin'},{personName:'Eka'},{personName:'Owen'}];
describe('attendance analytics consistency',()=>{
 it('uses one common weekday period for staff with complete, incomplete and missing rows',()=>{
  const data=buildAttendanceAnalytics([
   {staff:'ERWIN',date:'15/10/2026',checkIn:'08:00',checkOut:'17:00'},
   {staff:'Erwin',date:'14/11/2026',checkIn:'09:30',checkOut:'17:00'},
   {staff:'Owen',date:'16/10/2026',checkIn:'09:01',checkOut:'17:00'},
  ],directory);
  expect(data.attendanceOverview.totalWorkdays).toBe(22);
  expect(data.staffList.map(row=>row.totalDays)).toEqual([22,22,22]);
  expect(data.staffList[0]).toMatchObject({presentDays:1,onTimeDays:1,lateDays:0});
  expect(data.staffList[1]).toMatchObject({presentDays:0,absentDays:22,attendanceMatched:false});
  expect(data.staffList[2]).toMatchObject({presentDays:1,onTimeDays:0,lateDays:1,disciplineRate:0});
  expect(data.attendanceRecords).toHaveLength(66);
 });
 it('matches a uniquely expanded source name without arbitrary substring assignments',()=>{
  const data=buildAttendanceAnalytics([{staff:'Eka Putra',date:'2026-11-02',checkIn:'08:00',checkOut:'17:00'}],directory);
  expect(data.staffList.find(row=>row.name==='Eka')).toMatchObject({presentDays:1,attendanceMatched:true});
  const ambiguous=buildAttendanceAnalytics([{staff:'Andi',date:'2026-11-02',checkIn:'08:00',checkOut:'17:00'}],[{personName:'Andi Satu'},{personName:'Andi Dua'}]);
  expect(ambiguous.staffList.every(row=>row.presentDays===0)).toBe(true);
 });
 it('never merges an exact Lion S Zacharia sheet into Zakaria',()=>{
  const rows=[{staff:'Lion S Zacharia',date:'2026-11-02',checkIn:'08:00',checkOut:'17:00'}];
  const data=buildAttendanceAnalytics(rows,[{personName:'Zakaria Immanuel'},{personName:'Lion S Zacharia'}]);
  expect(data.staffList[0].presentDays).toBe(0);
  expect(data.staffList[1].presentDays).toBe(1);
 });
 it('respects selected periods and represents missing pulses as attention, not present',()=>{
  const data=buildAttendanceAnalytics([
   {staff:'Erwin',date:'2026-10-01',checkIn:'08:00',checkOut:'17:00'},
   {staff:'Erwin',date:'2026-11-02',checkIn:'08:00',checkOut:'-'},
  ],directory,'2026-11-02','2026-11-06');
  expect(data.staffList[0]).toMatchObject({totalDays:5,presentDays:0,incompleteDays:1,absentDays:5,disciplineRate:0});
  expect(data.attendanceOverview.dateRangeStart).toBe('02/11/2026');
 });
 it('does not fabricate22/20/5-day benchmarks when dataset storage is unavailable',()=>{
  const data=buildAttendanceAnalytics([],directory,'2026-11-02','2026-11-06',false);
  expect(data.datasetAvailable).toBe(false);
  expect(data.staffList.map(row=>row.totalDays)).toEqual([0,0,0]);
  expect(data.attendanceRecords).toEqual([]);
  expect(data.performanceAlerts).toEqual([]);
 });
 it('reads Excel times correctly and skips the summary sheet',()=>{
  const workbook=new ExcelJS.Workbook();
  const sheet=workbook.addWorksheet('ERWIN');
  sheet.addRow(['NAMA','ERWIN']);sheet.addRow(['TANGGAL','CHECK IN','CHECK OUT']);
  sheet.addRow(['02/11/2026',0.375,{formula:'1/2',result:0.75}]);
  sheet.addRow(['03/11/2026','09:01','17:00']);
  const recap=workbook.addWorksheet('Rekap Kehadiran');
  recap.addRow(['Rekap','Not a staff']);recap.addRow(['Tanggal']);recap.addRow(['02/11/2026','08:00','17:00']);
  const rows=attendanceRowsFromWorkbook(workbook);
  expect(rows).toHaveLength(2);
  expect(rows[0]).toMatchObject({checkIn:'09:00:00',checkOut:'18:00:00'});
  const data=buildAttendanceAnalytics(rows,directory);
  expect(data.staffList[0]).toMatchObject({totalDays:2,presentDays:2,onTimeDays:1,lateDays:1,attendanceRate:100,disciplineRate:50});
 });
});
