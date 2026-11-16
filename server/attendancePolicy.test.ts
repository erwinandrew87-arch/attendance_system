import {describe, expect, it} from 'vitest';
import {attendanceDayStatus, getAttendanceWorkdays, normalizeAttendanceDate, normalizeAttendanceTime, resolveAttendancePeriod, summarizeAttendance} from '../shared/attendancePolicy';

describe('attendance weekday and discipline policy', () => {
  it('counts inclusive Mon-Fri only, including cross-month periods', () => {
    expect(getAttendanceWorkdays({startDate:'2026-10-15',endDate:'2026-11-14'})).toHaveLength(22);
    expect(getAttendanceWorkdays({startDate:'2026-11-14',endDate:'2026-11-15'})).toEqual([]);
    expect(getAttendanceWorkdays({startDate:'2026-11-16',endDate:'2026-11-16'})).toEqual(['2026-11-16']);
  });
  it('rejects invalid dates and preserves valid leap-day dates', () => {
    expect(normalizeAttendanceDate('29/02/2024')).toBe('2024-02-29');
    expect(normalizeAttendanceDate('29/02/2026')).toBe('');
    expect(normalizeAttendanceDate('2026-11-31')).toBe('');
    expect(normalizeAttendanceDate('2026-11-16T00:00:00Z')).toBe('2026-11-16');
    expect(getAttendanceWorkdays({startDate:'2026-12-01',endDate:'2026-11-01'})).toEqual([]);
  });
  it('derives one dataset period, not a period from each employee record count', () => {
    const period = resolveAttendancePeriod([{date:'15/10/2026'},{date:'14/11/2026'}]);
    expect(summarizeAttendance([],period).totalDays).toBe(22);
    expect(summarizeAttendance([{date:'16/10/2026',checkIn:'08:30',checkOut:'17:00'}],period).totalDays).toBe(22);
    expect(resolveAttendancePeriod([],undefined,undefined)).toEqual({startDate:'',endDate:''});
  });
  it('normalizes clocks before checking strict 09:00 cutoff', () => {
    expect(normalizeAttendanceTime('9:00')).toBe('09:00:00');
    expect(normalizeAttendanceTime('9.01')).toBe('09:01:00');
    expect(normalizeAttendanceTime(0.375)).toBe('09:00:00');
    expect(normalizeAttendanceTime('5:00 PM')).toBe('17:00:00');
    expect(normalizeAttendanceTime('25:00')).toBe('-');
    expect(normalizeAttendanceTime('')).toBe('-');
    expect(attendanceDayStatus('09:00','17:00')).toBe('Hadir');
    expect(attendanceDayStatus('09:00:01','17:00')).toBe('Terlambat');
  });
  it('keeps late and absence distinct while both reduce discipline', () => {
    const rows = [
      {date:'2026-11-02',checkIn:'08:50',checkOut:'17:00'},
      {date:'2026-11-03',checkIn:'09:01',checkOut:'17:00'},
      {date:'2026-11-04',checkIn:'08:00',checkOut:'17:00'},
      {date:'2026-11-05',checkIn:'08:00',checkOut:'17:00'},
      {date:'2026-11-07',checkIn:'08:00',checkOut:'17:00'}, // Saturday must not inflate attendance
    ];
    const stats = summarizeAttendance(rows,{startDate:'2026-11-02',endDate:'2026-11-08'});
    expect(stats).toMatchObject({totalDays:5,presentDays:4,onTimeDays:3,lateDays:1,absentDays:1,attendanceRate:80,disciplineRate:60,punctualityRate:75});
    expect(stats.records).toHaveLength(5);
    expect(stats.records.at(-1)?.status).toBe('Tidak Hadir');
  });
  it('requires both valid check-in and check-out; partial pulses get attention and count absent', () => {
    const stats = summarizeAttendance([
      {date:'2026-11-02',checkIn:'08:00',checkOut:'-'},
      {date:'2026-11-03',checkIn:'-',checkOut:'17:00'},
      {date:'2026-11-04',checkIn:'',checkOut:null},
      {date:'2026-11-05',checkIn:'invalid',checkOut:'invalid'},
      {date:'2026-11-06',checkIn:'09:00',checkOut:'17:00'},
    ],{startDate:'2026-11-02',endDate:'2026-11-06'});
    expect(stats).toMatchObject({totalDays:5,presentDays:1,onTimeDays:1,lateDays:0,absentDays:4,incompleteDays:2,disciplineRate:20});
  });
  it('deduplicates dates and uses earliest check-in / latest check-out', () => {
    const stats = summarizeAttendance([
      {date:'02/11/2026',check_in:'09:30',check_out:'16:00'},
      {date:'2026-11-02',check_in:'08:30',check_out:'18:00'},
      {date:'2026-10-30',check_in:'08:30',check_out:'18:00'},
    ],{startDate:'2026-11-02',endDate:'2026-11-02'});
    expect(stats).toMatchObject({totalDays:1,presentDays:1,onTimeDays:1,lateDays:0,disciplineRate:100});
    expect(stats.records[0]).toMatchObject({checkIn:'08:30:00',checkOut:'18:00:00'});
  });
  it('honors empty requested periods instead of falling back to unrelated months or benchmark22', () => {
    const period=resolveAttendancePeriod([{date:'2026-10-01'}],'2026-11-02','2026-11-06');
    const stats=summarizeAttendance([{date:'2026-10-01',checkIn:'08:00',checkOut:'17:00'}],period);
    expect(stats).toMatchObject({totalDays:5,presentDays:0,absentDays:5,disciplineRate:0});
    expect(summarizeAttendance([],{startDate:'',endDate:''})).toMatchObject({totalDays:0,attendanceRate:0,disciplineRate:0});
  });
});
