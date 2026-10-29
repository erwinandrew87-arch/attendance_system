import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { sdk } from "./_core/sdk";
import { publicProcedure, protectedProcedure, adminProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { storagePut } from "./storage";
import { AttendanceProcessor } from "./attendance_processor.ts";
import { normalizeAttendanceName } from "./attendanceNameMatcher";
import ExcelJS from "exceljs";
import { getDb } from "./db";
import { canDeleteAttendanceReport, buildAttendanceReportAuthError, buildAttendanceReportDeleteError, buildAttendanceReportDeleteSuccess } from "./attendanceReportAccess";
import { sendTelegramNotification } from "./telegram";
import { attendanceFiles, attendanceReports, staffProfiles, leaveRequests, itemRequests, users, adminWhitelist, inventory, inventoryHistory, taskCategories, taskDepartments, tasks, taskActivities, taskChecklistItems, chatMessages, roomCatalogs, roomBookings, bookingRooms, telegramAccessCodes, announcements } from "../drizzle/schema";
import { and, asc, desc, eq, gte, lte, or, ne, inArray } from "drizzle-orm";
import { readFileSync, writeFileSync, unlinkSync } from "fs";
import { join, dirname } from "path";
import { tmpdir } from "os";
import { fileURLToPath } from "url";
import { uploadSnapshotToSheet, extractGoogleId, type BackupSnapshot } from "./googleBackup";
import { approveTask, returnForRevision, isExcludedFromKpi, timelinessScoreFromDates, responsivenessScoreFromDates, documentationScoreFromEvidence, kpiMetricsFromTask, weightedKpiAverage } from "./kpiQuality";
import { sanitizeTaskKpiResponses } from "./kpiResponse";
import { isTaskAssignedToStaff } from "./taskAuthorization";
import { filterTasksForAdminScope, canAdminReviewTask } from "./taskReviewAccess";
import { groupChecklistItemsByAssignee } from "./checklistAssignment";
import { buildAdminTaskUpdate, buildStaffTaskUpdate, canDeleteTask, canReturnTaskForRevision, isTaskKpiFinalized } from "./taskMutationPolicy";
import { canDeleteRoomBooking, roomBookingDeleteDeniedMessage } from "./roomBookingMutationPolicy";
import { hasRoomBookingTimeOverlap, uniqueRoomIds, validateRoomBookingWindow } from "./roomBookingValidation";
import { isInlineTaskProofImage, preserveTaskProofLink } from "./taskProofLink";
import { hasOwnerLikeAdminScope } from "./adminAuthorization";
import { formatJakartaEventDateTime, getEventChecklistCutoff, parseJakartaDateTimeInput } from "../shared/eventChecklistDiscipline";
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function getTaskDocumentationEvidence(database: any, taskId: number) {
  const activities = await database.select().from(taskActivities).where(eq(taskActivities.taskId, taskId));
  return {
    activityCount: activities.length,
    activityNotesCount: activities.filter((activity: any) => Boolean(String(activity.notes ?? "").trim())).length,
  };
}

async function getAttendanceStaffDirectory(database: any) {
  return database
    .select({ personId: staffProfiles.personId, personName: staffProfiles.personName })
    .from(staffProfiles)
    .where(eq(staffProfiles.status, "Aktif"));
}

function isOwnerIdentity(user: any): boolean {
  return Boolean(user?.openId && user.openId === process.env.OWNER_OPEN_ID) ||
    Boolean(user?.email && (user.email.toLowerCase() === (process.env.OWNER_EMAIL || "erwin.andrew87@gmail.com").toLowerCase()));
}

async function getAdminAllowedDepartmentIds(database: any, user: any): Promise<number[] | null> {
  if (!user || user.role !== "admin") return null;
  // Owner and Super Admin have full access (null bypasses department restriction).
  if (isOwnerIdentity(user)) return null;

  const [reviewer] = await database
    .select({ departmentId: adminWhitelist.departmentId, departmentIds: adminWhitelist.departmentIds, permissions: adminWhitelist.permissions, isSuperAdmin: adminWhitelist.isSuperAdmin })
    .from(adminWhitelist)
    .where(eq(adminWhitelist.email, user.email))
    .limit(1);

  if (!reviewer) return []; // Not whitelisted
  if (hasOwnerLikeAdminScope(false, Boolean(reviewer.isSuperAdmin))) return null;

  try {
    const parsed = JSON.parse(reviewer.departmentIds || "[]");
    const list: number[] = Array.isArray(parsed) ? parsed.map((id: any) => Number(id)).filter((id: any) => Number.isInteger(id) && id > 0) : [];
    if (reviewer.departmentId && !list.includes(Number(reviewer.departmentId))) {
      list.push(Number(reviewer.departmentId));
    }
    // A wildcard controls menu access, not review scope. Super Admin is handled above;
    // other admins with no assigned fields must see no tasks.
    return list;
  } catch {
    return reviewer.departmentId ? [Number(reviewer.departmentId)] : [];
  }
}

function parseDepartmentIds(value: unknown): number[] {
  if (Array.isArray(value)) return value.map(Number).filter((id) => Number.isInteger(id) && id > 0);
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed.map(Number).filter((id) => Number.isInteger(id) && id > 0) : [];
  } catch {
    return [];
  }
}

function profileDepartmentIds(profile: any): number[] {
  const ids = parseDepartmentIds(profile?.departmentIds);
  const primary = Number(profile?.departmentId);
  if (Number.isInteger(primary) && primary > 0 && !ids.includes(primary)) ids.push(primary);
  return ids;
}

async function resolveTaskReviewScope(database: any, task: any) {
  const explicitId = Number(task?.departmentId);
  if (Number.isInteger(explicitId) && explicitId > 0) return { ...task, departmentIds: [explicitId] };
  const staffId = String(task?.staffId ?? "").trim();
  const staffName = String(task?.staffName ?? "").trim();
  const conditions: any[] = [];
  if (staffId) {
    const numericId = Number(staffId);
    if (Number.isInteger(numericId) && numericId > 0) {
      conditions.push(eq(staffProfiles.userId, numericId));
      conditions.push(eq(staffProfiles.id, numericId));
    }
    conditions.push(eq(staffProfiles.personId, staffId));
  }
  if (staffName) conditions.push(eq(staffProfiles.personName, staffName));
  if (conditions.length === 0) return { ...task, departmentIds: [] };
  const profiles = await database.select({ departmentId: staffProfiles.departmentId, departmentIds: staffProfiles.departmentIds })
    .from(staffProfiles).where(or(...conditions));
  const ids = Array.from(new Set(profiles.flatMap(profileDepartmentIds)));
  return { ...task, departmentIds: ids, departmentId: ids[0] ?? null };
}

async function assertAdminCanReviewTask(database: any, user: any, task: any) {
  if (user?.role !== "admin") throw new Error("Akses khusus admin");
  const allowedIds = await getAdminAllowedDepartmentIds(database, user);
  const scopedTask = await resolveTaskReviewScope(database, task);
  if (!canAdminReviewTask({ ...scopedTask, createdByAdminEmail: task?.createdByAdminEmail }, allowedIds, user?.email)) {
    throw new Error("Tugas ini berada di Bagian lain dan tidak termasuk kewenangan review Anda");
  }
}

function assertStaffChecklistEventOpen(task: any, now: Date = new Date()) {
  const cutoff = getEventChecklistCutoff(task?.eventAt);
  if (!cutoff || now.getTime() < cutoff.getTime()) return;
  throw new Error(`Pengumpulan checklist acara telah ditutup. Batas pengumpulan adalah ${formatJakartaEventDateTime(cutoff)} (30 menit sebelum acara).`);
}

async function assertTaskConversationAccess(database: any, user: any, task: any) {
  if (user?.role === "admin") {
    await assertAdminCanReviewTask(database, user, task);
    return;
  }
  const [profile] = await database
    .select()
    .from(staffProfiles)
    .where(eq(staffProfiles.userId, user.id))
    .limit(1);
  if (!isTaskAssignedToStaff(task, user, profile)) {
    throw new Error("Anda tidak memiliki akses ke dokumentasi tugas ini");
  }
}

function reportCellText(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (value && typeof value === "object" && "text" in value) return String((value as { text?: unknown }).text ?? "");
  return String(value ?? "").trim();
}

function reportDateToIso(value: unknown): string {
  const text = reportCellText(value);
  const iso = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  const dmy = text.match(/^(\d{1,2})[\\/. -](\d{1,2})[\\/. -](\d{4})/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  return "";
}

function isoDateToDisplay(value: string): string {
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : "";
}

const ATTENDANCE_STORAGE_TIMEOUT_MS = 10_000;

function withTimeout<T>(operation: Promise<T>, label: string, timeoutMs = ATTENDANCE_STORAGE_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs);
    operation.then(
      value => {
        clearTimeout(timer);
        resolve(value);
      },
      error => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function fetchWithTimeout(url: string, label: string): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ATTENDANCE_STORAGE_TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal });
  } catch (error) {
    throw new Error(`${label}: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    clearTimeout(timeout);
  }
}

async function readLatestAttendanceReport(database: any, personName: string, startDate?: string, endDate?: string) {
  const [report] = await database.select().from(attendanceReports).orderBy(desc(attendanceReports.createdAt)).limit(1);
  if (!report?.storageKey) return null;

  try {
    const { storageGetSignedUrl } = await import("./storage");
    const reportUrl = await withTimeout(storageGetSignedUrl(report.storageKey), "Attendance report signed URL");
    const response = await fetchWithTimeout(reportUrl, "Attendance report download");
    if (!response.ok) return null;
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(Buffer.from(await response.arrayBuffer()) as any);
        const target = normalizeAttendanceName(personName);
    const targetTokens = target.split(" ").filter(Boolean);
    let matchedWorksheet = workbook.worksheets.find((worksheet) => {
      const sheetPersonName = reportCellText(worksheet.getCell(1, 2).value);
      return normalizeAttendanceName(sheetPersonName) === target;
    });
    if (!matchedWorksheet) {
      matchedWorksheet = workbook.worksheets.find((worksheet) => {
        const sheetPersonName = reportCellText(worksheet.getCell(1, 2).value);
        const sheetNorm = normalizeAttendanceName(sheetPersonName);
        if (!sheetNorm) return false;
        const sheetTokens = sheetNorm.split(" ").filter(Boolean);
        // Also check if any significant first name or last name token matches (e.g., Zakaria vs Zacharia)
        const hasTokenOverlap = sheetTokens.some(token => targetTokens.includes(token)) || targetTokens.some(token => sheetTokens.includes(token));
        return hasTokenOverlap || sheetTokens.every((token) => targetTokens.includes(token)) || targetTokens.every((token) => sheetTokens.includes(token)) || target.includes(sheetNorm) || sheetNorm.includes(target);
      });
    }
    if (!matchedWorksheet) return null;
    const worksheet = matchedWorksheet;
    const attendance: Array<{ date: string; check_in: string; check_out: string }> = [];
    let firstDate = "";
    let lastDate = "";
    let fullFirstDate = "";
    let fullLastDate = "";
    for (let rowNumber = 3; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      const date = reportDateToIso(row.getCell(1).value);
      if (!date) continue;
      if (!fullFirstDate || date < fullFirstDate) fullFirstDate = date;
      if (!fullLastDate || date > fullLastDate) fullLastDate = date;
      if (startDate && date < startDate) continue;
      if (endDate && date > endDate) continue;
      if (!firstDate || date < firstDate) firstDate = date;
      if (!lastDate || date > lastDate) lastDate = date;
      attendance.push({
        date: `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`,
        check_in: reportCellText(row.getCell(2).value) || "-",
        check_out: reportCellText(row.getCell(3).value) || "-",
      });
    }
    return { attendance, firstDate: fullFirstDate || firstDate, lastDate: fullLastDate || lastDate, personName };
  } catch {
    return null;
  }
}

async function assertRoomBookingAvailability(
  database: any,
  input: { bookingId?: number; eventDate: string; startTime: string; endTime: string; roomIds: number[] },
) {
  validateRoomBookingWindow(input);
  const requestedRoomIds = uniqueRoomIds(input.roomIds);

  const existingBookings = await database.select().from(roomBookings).where(
    and(
      eq(roomBookings.eventDate, input.eventDate),
      or(eq(roomBookings.status, "Pending"), eq(roomBookings.status, "Disetujui")),
    ),
  );

  for (const booking of existingBookings) {
    if (input.bookingId !== undefined && booking.id === input.bookingId) continue;
    if (!hasRoomBookingTimeOverlap(input.startTime, input.endTime, booking.startTime, booking.endTime)) continue;

    const assignedRooms = await database.select().from(bookingRooms).where(eq(bookingRooms.bookingId, booking.id));
    const conflictNames = assignedRooms
      .filter((room: any) => requestedRoomIds.includes(room.roomId))
      .map((room: any) => room.roomName);

    if (conflictNames.length > 0) {
      throw new Error(`Ruangan (${conflictNames.join(", ")}) tidak tersedia pada ${input.eventDate} pukul ${booking.startTime}-${booking.endTime}. Silakan pilih ruangan atau jam lain.`);
    }
  }
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  attendance: router({
    processCSV: publicProcedure
      .input(z.object({
        csvContent: z.string(),
        contentEncoding: z.enum(["utf8", "base64"]).optional(),
        filename: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const tempDir = tmpdir();
        const inputFile = join(tempDir, `attendance_${Date.now()}.source`);
        const outputFile = join(tempDir, `report_${Date.now()}.xlsx`);
        
        try {
          const sourceBytes = input.contentEncoding === "base64"
            ? Buffer.from(input.csvContent, "base64")
            : Buffer.from(input.csvContent, "utf-8");
          writeFileSync(inputFile, sourceBytes);

          // Use AttendanceProcessor directly in Node for robust error handling, date filtering, and staff-name matching.
          const db = await getDb();
          const staffDirectory = db ? await getAttendanceStaffDirectory(db) : [];
          const csvBytes = readFileSync(inputFile);
          const processor = new AttendanceProcessor(
            csvBytes,
            input.startDate || undefined,
            input.endDate || undefined,
            staffDirectory,
          );
          
          await processor.save_excel(outputFile);
          const summary = processor.get_summary();

          const excelBuffer = readFileSync(outputFile);
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
          const reportFilename = `Laporan_Absensi_${input.startDate || 'start'}_to_${input.endDate || 'end'}_${timestamp}.xlsx`;
          
          const { key, url } = await storagePut(
            `attendance_reports/${reportFilename}`,
            excelBuffer,
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          );

          // Save to database if user is logged in
          let fileRecordId: number | null = null;
          if (db && ctx.user) {
            const sourceFilename = input.filename || "attendance.csv";
            const sourceExtension = sourceFilename.toLowerCase().endsWith(".xls")
              ? ".xls"
              : sourceFilename.toLowerCase().endsWith(".xlsx")
                ? ".xlsx"
                : ".csv";
            const sourceContentType = sourceExtension === ".xls"
              ? "application/vnd.ms-excel"
              : sourceExtension === ".xlsx"
                ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                : "text/csv";
            const sourceStorageKey = `attendance_files/file_${timestamp}${sourceExtension}`;
            await storagePut(sourceStorageKey, sourceBytes, sourceContentType);
            
            const [fileInsertResult] = await db.insert(attendanceFiles).values({
              userId: ctx.user.id,
              filename: sourceFilename,
              storageKey: sourceStorageKey,
              minDate: summary.date_range_start,
              maxDate: summary.date_range_end,
            });
            fileRecordId = fileInsertResult.insertId;

            // Save report history
            await db.insert(attendanceReports).values({
              userId: ctx.user.id,
              fileId: fileRecordId,
              filename: reportFilename,
              startDate: input.startDate || summary.date_range_start,
              endDate: input.endDate || summary.date_range_end,
              employeeCount: summary.total_employees,
              downloadUrl: url,
              storageKey: key,
            });
          }

          // Clean up temp files
          try { unlinkSync(inputFile); } catch (e) {}
          try { unlinkSync(outputFile); } catch (e) {}

          return {
            success: true,
            downloadUrl: url,
            message: 'Laporan berhasil diproses dan disimpan',
            summary: {
              ...summary,
              filename: input.filename || 'attendance.csv'
            },
          };
        } catch (err: any) {
          try { unlinkSync(inputFile); } catch (e) {}
          try { unlinkSync(outputFile); } catch (e) {}
          throw new Error(err.message || 'Gagal memproses file absensi');
        }
      }),

    getReports: publicProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db || !ctx.user) return [];
      
      const reports = await db.select()
        .from(attendanceReports)
        .where(eq(attendanceReports.userId, ctx.user.id))
        .orderBy(desc(attendanceReports.createdAt))
        .limit(10);
        
      return reports;
    }),

    deleteReport: publicProcedure
      .input(z.object({ reportId: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db || !ctx.user) {
          throw new Error(buildAttendanceReportAuthError());
        }

        const [report] = await db.select({ id: attendanceReports.id, userId: attendanceReports.userId })
          .from(attendanceReports)
          .where(eq(attendanceReports.id, input.reportId))
          .limit(1);

        if (!report || !canDeleteAttendanceReport(report, ctx.user.id)) {
          throw new Error(buildAttendanceReportDeleteError());
        }

        await db.delete(attendanceReports)
          .where(and(eq(attendanceReports.id, report.id), eq(attendanceReports.userId, ctx.user.id)));

        return buildAttendanceReportDeleteSuccess(report.id);
      }),

    getUploadedFiles: publicProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db || !ctx.user) return [];
      
      const files = await db.select()
        .from(attendanceFiles)
        .where(eq(attendanceFiles.userId, ctx.user.id))
        .orderBy(desc(attendanceFiles.createdAt))
        .limit(10);
        
      return files;
    }),

    deleteAttendanceDataset: protectedProcedure
      .input(z.object({ fileId: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db || !ctx.user) {
          throw new Error("Autentikasi diperlukan untuk menghapus dataset tersimpan");
        }
        if (ctx.user.role !== 'admin') {
          throw new Error("Hanya admin yang dapat menghapus dataset tersimpan");
        }

        const [fileRecord] = await db.select()
          .from(attendanceFiles)
          .where(eq(attendanceFiles.id, input.fileId))
          .limit(1);

        if (!fileRecord || fileRecord.userId !== ctx.user.id) {
          throw new Error("Dataset tidak ditemukan atau tidak memiliki izin akses");
        }

        await db.delete(attendanceFiles)
          .where(and(eq(attendanceFiles.id, fileRecord.id), eq(attendanceFiles.userId, ctx.user.id)));

        return { success: true, fileId: fileRecord.id };
      }),

    reprocessStoredCSV: publicProcedure
      .input(z.object({
        fileId: z.number(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db || !ctx.user) {
          throw new Error("Autentikasi diperlukan untuk mengakses dataset tersimpan");
        }

        const [fileRecord] = await db.select()
          .from(attendanceFiles)
          .where(eq(attendanceFiles.id, input.fileId))
          .limit(1);

        if (!fileRecord || fileRecord.userId !== ctx.user.id) {
          throw new Error("Dataset tidak ditemukan atau tidak memiliki izin akses");
        }

        // Fetch the original CSV/XLS source bytes from S3 via storageGetSignedUrl.
        const { storageGetSignedUrl } = await import("./storage");
        const signedUrl = await storageGetSignedUrl(fileRecord.storageKey);
        const sourceResp = await fetch(signedUrl);
        if (!sourceResp.ok) {
          throw new Error(`Gagal mengunduh file absensi tersimpan dari storage (${sourceResp.status})`);
        }
        const sourceBytes = Buffer.from(await sourceResp.arrayBuffer());

        const tempDir = tmpdir();
        const inputFile = join(tempDir, `attendance_reprocess_${Date.now()}.source`);
        const outputFile = join(tempDir, `report_reprocess_${Date.now()}.xlsx`);

        try {
          writeFileSync(inputFile, sourceBytes);
          const sourceBytesFromDisk = readFileSync(inputFile);
          const staffDirectory = await getAttendanceStaffDirectory(db);
          const processor = new AttendanceProcessor(
            sourceBytesFromDisk,
            input.startDate || undefined,
            input.endDate || undefined,
            staffDirectory,
          );

          await processor.save_excel(outputFile);
          const summary = processor.get_summary();

          const excelBuffer = readFileSync(outputFile);
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
          const reportFilename = `Laporan_Reprocess_${fileRecord.filename}_${input.startDate || 'start'}_to_${input.endDate || 'end'}_${timestamp}.xlsx`;

          const { key, url } = await storagePut(
            `attendance_reports/${reportFilename}`,
            excelBuffer,
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          );

          // Save report history
          await db.insert(attendanceReports).values({
            userId: ctx.user.id,
            fileId: fileRecord.id,
            filename: reportFilename,
            startDate: input.startDate || summary.date_range_start,
            endDate: input.endDate || summary.date_range_end,
            employeeCount: summary.total_employees,
            downloadUrl: url,
            storageKey: key,
          });

          try { unlinkSync(inputFile); } catch (e) {}
          try { unlinkSync(outputFile); } catch (e) {}

          return {
            success: true,
            downloadUrl: url,
            message: 'Dataset berhasil diproses ulang dengan periode baru',
            summary: {
              ...summary,
              filename: fileRecord.filename
            },
          };
        } catch (err: any) {
          try { unlinkSync(inputFile); } catch (e) {}
          try { unlinkSync(outputFile); } catch (e) {}
          throw new Error(err.message || 'Gagal memproses ulang dataset absensi');
        }
      }),

    // --- Portal Staff & Admin Endpoints ---
    staffLogin: publicProcedure
      .input(z.object({ accessCode: z.string().trim().min(1) }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        // Coba cari exact match dulu, lalu case-insensitive jika tidak ketemu
        let [profile] = await db.select()
          .from(staffProfiles)
          .where(eq(staffProfiles.accessCode, input.accessCode))
          .limit(1);

        if (!profile) {
          // Cari dengan sql case insensitive atau trim
          const allProfiles = await db.select().from(staffProfiles);
          const found = allProfiles.find(p => p.accessCode.trim().toLowerCase() === input.accessCode.trim().toLowerCase());
          if (found) profile = found;
        }

        if (!profile) {
          // Buat otomatis profil default demo jika kode akses valid diawali dengan STF atau EMP untuk kenyamanan testing
          if (input.accessCode.toUpperCase().startsWith("STF") || input.accessCode.toUpperCase().startsWith("EMP") || input.accessCode === "EMP-0SZMI5" || input.accessCode === "STF-001") {
            const [newUser] = await db.insert(users).values({
              openId: `staff_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              name: "Staff Demo (" + input.accessCode + ")",
              email: `${input.accessCode.toLowerCase()}@attendance.internal`,
              role: "user",
            });
            const [newProfile] = await db.insert(staffProfiles).values({
              userId: Number(newUser.insertId),
              personId: `EMP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
              personName: "Staff Demo " + input.accessCode,
              accessCode: input.accessCode,
              divisi: "Operasional",
              jabatan: "Fulltimer",
              status: "Aktif",
              annualLeaveBalance: 12,
            });
            // Re-fetch
            const [p2] = await db.select().from(staffProfiles).where(eq(staffProfiles.id, Number(newProfile.insertId))).limit(1);
            profile = p2;
          }
        }

        if (!profile) throw new Error("Kode akses staf tidak valid. Gunakan kode yang terdaftar di menu Manajemen Karyawan Admin.");

        let [user] = await db.select().from(users).where(eq(users.id, profile.userId)).limit(1);
        if (!user) {
          const [newUser] = await db.insert(users).values({
            openId: `staff_linked_${profile.id}_${Date.now()}`,
            name: profile.personName,
            email: `${profile.accessCode.toLowerCase()}@attendance.internal`,
            role: "user",
          });
          user = {
            id: Number(newUser.insertId),
            openId: `staff_linked_${profile.id}_${Date.now()}`,
            name: profile.personName,
            email: `${profile.accessCode.toLowerCase()}@attendance.internal`,
            loginMethod: "code",
            role: "user",
            createdAt: new Date(),
            updatedAt: new Date(),
            lastSignedIn: new Date(),
          };
        }

        const oneYearMs = 365 * 24 * 60 * 60 * 1000;
        const sessionToken = await sdk.createSessionToken(user.openId, {
          name: user.name || profile.personName,
          expiresInMs: oneYearMs,
        });
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: oneYearMs });

        return {
          success: true,
          personName: profile.personName,
          personId: profile.personId,
          annualLeaveBalance: profile.annualLeaveBalance,
          userId: profile.userId,
          sessionToken,
        };
      }),

    getMyAttendance: protectedProcedure
      .input(z.object({
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }).optional())
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) return { attendance: [], leaveBalance: 0, personName: ctx.user.name || "Staff", profileMapped: false, datasetAvailable: false, canManageInventory: false, canManageRoomBooking: false };

        const [profile] = await db.select()
          .from(staffProfiles)
          .where(eq(staffProfiles.userId, ctx.user.id))
          .limit(1);

        if (!profile) {
          return {
            attendance: [],
            leaveBalance: 0,
            personName: ctx.user.name || "Staff",
            profileMapped: false,
            datasetAvailable: false,
            canManageInventory: false,
            canManageRoomBooking: false,
            message: "Profil staff belum dipetakan oleh admin.",
          };
        }

        const personName = profile.personName;
        const leaveBalance = profile.annualLeaveBalance;
        // Person ID is preferred, but older CSV files and manually imported datasets
        // may omit it or use a different identifier namespace. The query below uses
        // the profile name as a safe, unique fallback instead of returning an empty page.
        // Staff reads the latest dataset uploaded by the admin, never a file owned by the staff account.
        const [fileRecord] = await db.select()
          .from(attendanceFiles)
          .orderBy(desc(attendanceFiles.createdAt))
          .limit(1);

        if (!fileRecord) {
          return { attendance: [], leaveBalance, personName, profileMapped: true, datasetAvailable: false, canManageInventory: profile.canManageInventory, canManageRoomBooking: profile.canManageRoomBooking, dateRange: { start: "", end: "" } };
        }

        const staffDirectory = await getAttendanceStaffDirectory(db);
        let csvBuffer: Buffer | null = null;
        try {
          const { storageGetSignedUrl } = await import("./storage");
          const signedUrl = await storageGetSignedUrl(fileRecord.storageKey);
          const csvResp = await fetch(signedUrl);
          if (csvResp.ok) csvBuffer = Buffer.from(await csvResp.arrayBuffer());
        } catch {
          csvBuffer = null;
        }

        if (csvBuffer) {
          // Always run processor without strict date clipping first to get all uploaded rows,
          // then optionally filter or return all attendance so staff never see an empty table if their upload spans different dates.
          let fullProcessor: AttendanceProcessor | null = null;
          try {
            fullProcessor = new AttendanceProcessor(csvBuffer, undefined, undefined, staffDirectory);
          } catch {
            fullProcessor = null;
          }

          if (fullProcessor) {
            const summary = fullProcessor.get_summary();
            const personDataById = profile.personId ? fullProcessor.get_person_attendance(profile.personId) : { personName: "", attendance: [] };
            const personData = personDataById.attendance.length > 0
              ? personDataById
              : fullProcessor.get_person_attendance_by_name(personName);
            
            // If requested dates are provided, try filtering; if resulting attendance is empty, fallback to full attendance for this person
            let finalAttendance = personData.attendance;
            if (input?.startDate && input?.endDate && finalAttendance.length > 0) {
              const filtered = finalAttendance.filter(row => {
                // row.date is DD/MM/YYYY
                const parts = row.date.split("/");
                if (parts.length === 3) {
                  const iso = `${parts[2]}-${parts[1]}-${parts[0]}`;
                  return iso >= input.startDate! && iso <= input.endDate!;
                }
                return true;
              });
              if (filtered.length > 0) {
                finalAttendance = filtered;
              }
            }

            return {
              attendance: finalAttendance,
              leaveBalance,
              personName: personData.personName || personName,
              profileMapped: true,
              datasetAvailable: true,
              attendanceMatched: finalAttendance.length > 0,
              attendanceMatchMethod: personDataById.attendance.length > 0 ? "personId" : "name",
              canManageInventory: profile.canManageInventory,
              canManageRoomBooking: profile.canManageRoomBooking,
              dateRange: { start: summary.date_range_start, end: summary.date_range_end },
            };
          }
        }

        const reportData = await readLatestAttendanceReport(db, personName, input?.startDate, input?.endDate);
        if (reportData) {
          return {
            attendance: reportData.attendance,
            leaveBalance,
            personName: reportData.personName || personName,
            profileMapped: true,
            datasetAvailable: true,
            attendanceMatched: reportData.attendance.length > 0,
            attendanceMatchMethod: "generated-report",
            canManageInventory: profile.canManageInventory,
            canManageRoomBooking: profile.canManageRoomBooking,
            dateRange: { start: isoDateToDisplay(reportData.firstDate), end: isoDateToDisplay(reportData.lastDate) },
          };
        }

        return { attendance: [], leaveBalance, personName, profileMapped: true, datasetAvailable: false, canManageInventory: profile.canManageInventory, canManageRoomBooking: profile.canManageRoomBooking, dateRange: { start: "", end: "" } };
      }),

    getLeaveRequests: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];

      if (ctx.user.role === 'admin') {
        return await db.select().from(leaveRequests).orderBy(desc(leaveRequests.createdAt));
      } else {
        return await db.select()
          .from(leaveRequests)
          .where(eq(leaveRequests.userId, ctx.user.id))
          .orderBy(desc(leaveRequests.createdAt));
      }
    }),

    requestLeave: protectedProcedure
      .input(z.object({
        startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        reason: z.string().trim().min(3).max(2000),
      }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        if (input.startDate > input.endDate) throw new Error("Tanggal mulai cuti tidak boleh lebih besar dari tanggal akhir");

        const [profile] = await db.select()
          .from(staffProfiles)
          .where(eq(staffProfiles.userId, ctx.user.id))
          .limit(1);
        if (!profile || !profile.personId) throw new Error("Profil staff belum dipetakan oleh admin");

        const start = new Date(`${input.startDate}T00:00:00Z`);
        const end = new Date(`${input.endDate}T00:00:00Z`);
        const requestedDays = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
        if (requestedDays > profile.annualLeaveBalance) {
          throw new Error(`Saldo cuti tidak mencukupi. Pengajuan ini memerlukan ${requestedDays} hari, saldo tersedia ${profile.annualLeaveBalance} hari.`);
        }

        await db.insert(leaveRequests).values({
          userId: ctx.user.id,
          personName: profile.personName,
          startDate: input.startDate,
          endDate: input.endDate,
          reason: input.reason,
          status: "pending",
        });

        return { success: true, requestedDays, message: "Pengajuan cuti berhasil dikirim" };
      }),

    updateLeaveStatus: protectedProcedure
      .input(z.object({
        requestId: z.number(),
        status: z.enum(["approved", "rejected"]),
        adminNote: z.string().max(2000).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Hanya admin yang dapat menyetujui cuti");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const [request] = await db.select().from(leaveRequests).where(eq(leaveRequests.id, input.requestId)).limit(1);
        if (!request) throw new Error("Pengajuan cuti tidak ditemukan");
        if (request.status !== "pending") throw new Error("Pengajuan cuti ini sudah diproses sebelumnya");

        let requestedDays = 0;
        if (input.status === "approved") {
          const start = new Date(`${request.startDate}T00:00:00Z`);
          const end = new Date(`${request.endDate}T00:00:00Z`);
          requestedDays = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
          const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, request.userId)).limit(1);
          if (!profile) throw new Error("Profil staff untuk pengajuan ini tidak ditemukan");
          if (requestedDays > profile.annualLeaveBalance) {
            throw new Error(`Saldo cuti ${profile.personName} tidak mencukupi untuk persetujuan ini`);
          }
          await db.update(staffProfiles)
            .set({ annualLeaveBalance: profile.annualLeaveBalance - requestedDays })
            .where(eq(staffProfiles.userId, request.userId));
        }

        await db.update(leaveRequests)
          .set({ status: input.status, adminNote: input.adminNote || null })
          .where(eq(leaveRequests.id, input.requestId));

        return {
          success: true,
          requestedDays,
          message: `Pengajuan cuti berhasil ${input.status === "approved" ? "disetujui" : "ditolak"}`,
        };
      }),

    deleteLeaveRequest: protectedProcedure
      .input(z.object({ requestId: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Hanya admin yang dapat menghapus pengajuan cuti");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        await db.delete(leaveRequests).where(eq(leaveRequests.id, input.requestId));
        return { success: true, message: "Pengajuan cuti berhasil dihapus" };
      }),

    getItemRequests: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];

      if (ctx.user.role === 'admin') {
        return await db.select().from(itemRequests).orderBy(desc(itemRequests.createdAt));
      } else {
        return await db.select()
          .from(itemRequests)
          .where(eq(itemRequests.userId, ctx.user.id))
          .orderBy(desc(itemRequests.createdAt));
      }
    }),

    requestItem: protectedProcedure
      .input(z.object({
        itemName: z.string().trim().min(2).max(255),
        description: z.string().max(2000).optional(),
        branch: z.enum(["Puri", "HOB", "LOT"]),
        room: z.string().trim().min(1).max(128),
        quantity: z.number().int().positive().max(100000),
        price: z.string().trim().min(1).max(64),
      }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const [profile] = await db.select()
          .from(staffProfiles)
          .where(eq(staffProfiles.userId, ctx.user.id))
          .limit(1);
        
        const personName = profile?.personName || ctx.user.name || "Staff";

        await db.insert(itemRequests).values({
          userId: ctx.user.id,
          personName,
          itemName: input.itemName,
          description: input.description || null,
          branch: input.branch,
          room: input.room,
          quantity: input.quantity,
          price: input.price,
          status: "pending",
        });

        return { success: true, message: "Pengajuan barang berhasil dikirim" };
      }),

    updateItemRequestStatus: protectedProcedure
      .input(z.object({
        requestId: z.number(),
        status: z.enum(["approved", "rejected"]),
        adminNote: z.string().max(2000).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Hanya admin yang dapat menyetujui pengajuan barang");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const [request] = await db.select().from(itemRequests).where(eq(itemRequests.id, input.requestId)).limit(1);
        if (!request) throw new Error("Pengajuan barang tidak ditemukan");
        if (request.status !== "pending") throw new Error("Pengajuan barang ini sudah diproses sebelumnya");

        await db.update(itemRequests)
          .set({ status: input.status, adminNote: input.adminNote || null })
          .where(eq(itemRequests.id, input.requestId));

        return {
          success: true,
          message: `Pengajuan barang berhasil ${input.status === "approved" ? "disetujui" : "ditolak"}`,
        };
      }),

    deleteItemRequest: protectedProcedure
      .input(z.object({ requestId: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Hanya admin yang dapat menghapus pengajuan barang");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        await db.delete(itemRequests).where(eq(itemRequests.id, input.requestId));
        return { success: true, message: "Pengajuan barang berhasil dihapus" };
      }),

    listStaffProfiles: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(staffProfiles).orderBy(desc(staffProfiles.personName));
    }),

    addStaff: protectedProcedure
      .input(z.object({
        personName: z.string().trim().min(2).max(255),
        divisi: z.string().trim().min(2).max(255),
        departmentId: z.number().int().positive().nullable().optional(),
        departmentIds: z.array(z.number()).optional(),
        jabatan: z.string().trim().min(2).max(128).default("Staff"),
        accessCode: z.string().trim().min(3).max(64),
        telegramChatId: z.string().trim().max(128).optional(),
        canManageRoomBooking: z.boolean().default(false),
        canManageInventory: z.boolean().default(false),
        status: z.enum(["Aktif", "Terminate"]).default("Aktif"),
        annualLeaveBalance: z.number().int().min(0).max(366).default(12),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const deptIds = input.departmentIds && input.departmentIds.length > 0 ? input.departmentIds : (input.departmentId ? [input.departmentId] : []);
        const primaryDeptId = input.departmentId ?? deptIds[0] ?? null;

        const [newUser] = await db.insert(users).values({
          openId: `staff_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: input.personName,
          email: `${input.accessCode.toLowerCase()}@attendance.internal`,
          role: "user",
        });

        await db.insert(staffProfiles).values({
          userId: Number(newUser.insertId),
          personId: `EMP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
          personName: input.personName,
          accessCode: input.accessCode,
          telegramChatId: input.telegramChatId || null,
          divisi: input.divisi,
          departmentId: primaryDeptId,
          departmentIds: JSON.stringify(deptIds),
          jabatan: input.jabatan,
          canManageRoomBooking: input.canManageRoomBooking,
          canManageInventory: input.canManageInventory,
          status: input.status,
          annualLeaveBalance: input.annualLeaveBalance,
        });

        return { success: true, message: "Karyawan baru berhasil ditambahkan" };
      }),

    updateStaffDetails: protectedProcedure
      .input(z.object({
        staffId: z.number().int().positive(),
        personName: z.string().trim().min(2).max(255),
        divisi: z.string().trim().min(2).max(255),
        departmentId: z.number().int().positive().nullable().optional(),
        departmentIds: z.array(z.number()).optional(),
        jabatan: z.string().trim().min(2).max(128),
        accessCode: z.string().trim().min(3).max(64).optional(),
        telegramChatId: z.string().trim().max(128).optional(),
        canManageRoomBooking: z.boolean(),
        canManageInventory: z.boolean().default(false),
        status: z.enum(["Aktif", "Terminate"]),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

                const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.id, input.staffId)).limit(1);
        if (!profile) throw new Error("Data karyawan tidak ditemukan");
        const deptIds = input.departmentIds && input.departmentIds.length > 0 ? input.departmentIds : (input.departmentId ? [input.departmentId] : []);
        const primaryDeptId = input.departmentId ?? deptIds[0] ?? null;
        await db.update(staffProfiles)
          .set({
            personName: input.personName,
            divisi: input.divisi,
            departmentId: primaryDeptId,
            departmentIds: JSON.stringify(deptIds),
            jabatan: input.jabatan,
            ...(input.accessCode ? { accessCode: input.accessCode } : {}),
            telegramChatId: input.telegramChatId || null,
            canManageRoomBooking: input.canManageRoomBooking,
            canManageInventory: input.canManageInventory,
            status: input.status,
          })
                    .where(eq(staffProfiles.id, input.staffId));

        // Keep the authenticated user identity and legacy task labels synchronized
        // with the profile so renames are reflected throughout both portals.
        await db.update(users).set({ name: input.personName }).where(eq(users.id, profile.userId));
        const staffIdentityValues = [
          String(profile.userId),
          String(profile.id),
          String(profile.personId ?? "").trim(),
        ].filter(Boolean);
        const taskIdentityConditions = [eq(tasks.staffName, profile.personName)];
        if (staffIdentityValues.length > 0) taskIdentityConditions.push(inArray(tasks.staffId, staffIdentityValues));
        await db.update(tasks)
          .set({ staffName: input.personName })
          .where(or(...taskIdentityConditions));

        return { success: true, message: "Data karyawan berhasil diperbarui" };
      }),

    deleteStaff: protectedProcedure
      .input(z.object({ staffId: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.id, input.staffId)).limit(1);
        if (!profile) throw new Error("Data karyawan tidak ditemukan");
        await db.delete(staffProfiles).where(eq(staffProfiles.id, input.staffId));
        return { success: true, message: `Data karyawan ${profile.personName} berhasil dihapus` };
      }),

    setInventoryAccess: protectedProcedure
      .input(z.object({ staffId: z.number().int().positive(), canManageInventory: z.boolean() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        await db.update(staffProfiles).set({ canManageInventory: input.canManageInventory }).where(eq(staffProfiles.id, input.staffId));
        return { success: true, canManageInventory: input.canManageInventory };
      }),

    setAnnualLeaveBalance: protectedProcedure
      .input(z.object({ userId: z.number().int().positive(), annualLeaveBalance: z.number().int().min(0).max(366) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        await db.update(staffProfiles)
          .set({ annualLeaveBalance: input.annualLeaveBalance })
          .where(eq(staffProfiles.userId, input.userId));
        return { success: true, annualLeaveBalance: input.annualLeaveBalance };
      }),

    getAdminAnalytics: protectedProcedure
      .input(z.object({ startDate: z.string().optional(), endDate: z.string().optional() }).optional())
      .query(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new Error("Akses khusus admin");
      }
      const db = await getDb();
      if (!db) return { staffList: [], attendanceOverview: {}, performanceAlerts: [] };

      const allProfiles = await db.select().from(staffProfiles);
      const profileNames = new Set(allProfiles.map(p => p.personName));

      // Try reading from the latest generated attendance report workbook first
      const [latestReport] = await db.select().from(attendanceReports).orderBy(desc(attendanceReports.createdAt)).limit(1);
      if (latestReport?.storageKey) {
        try {
          const { storageGetSignedUrl } = await import("./storage");
          const reportUrl = await withTimeout(storageGetSignedUrl(latestReport.storageKey), "Attendance report signed URL");
          const reportResp = await fetchWithTimeout(reportUrl, "Attendance report download");
          if (reportResp.ok) {
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.load(Buffer.from(await reportResp.arrayBuffer()) as any);
            const staffList: Array<{ name: string; totalDays: number; presentDays: number; attendanceRate: number }> = [];
            let minDate = "";
            let maxDate = "";

            for (const worksheet of workbook.worksheets) {
              const sheetName = reportCellText(worksheet.getCell(1, 2).value) || worksheet.name;
              if (!sheetName || sheetName.toLowerCase().includes("summary") || sheetName.toLowerCase().includes("rekap")) continue;
              let presentCount = 0;
              let totalDaysCount = 0;
              for (let r = 3; r <= worksheet.rowCount; r++) {
                const row = worksheet.getRow(r);
                const d = reportDateToIso(row.getCell(1).value);
                if (!d) continue;
                totalDaysCount++;
                if (!minDate || d < minDate) minDate = d;
                if (!maxDate || d > maxDate) maxDate = d;
                const checkIn = reportCellText(row.getCell(2).value);
                if (checkIn && checkIn !== "-") {
                  presentCount++;
                }
              }
              const totalDays = totalDaysCount > 0 ? totalDaysCount : 20;
              staffList.push({
                name: sheetName,
                totalDays,
                presentDays: presentCount,
                attendanceRate: totalDays > 0 ? Math.round((presentCount / totalDays) * 100) : 0,
              });
            }

            if (staffList.length > 0) {
              const existingNames = new Set(staffList.map(s => s.name));
              for (const p of allProfiles) {
                if (!existingNames.has(p.personName)) {
                  staffList.push({
                    name: p.personName,
                    totalDays: 20,
                    presentDays: 0,
                    attendanceRate: 0,
                  });
                }
              }
              const attendanceRecords: Array<{ date: string; staff: string; checkIn: string; checkOut: string; status: string }> = [];
              for (const worksheet of workbook.worksheets) {
                const sheetName = reportCellText(worksheet.getCell(1, 2).value) || worksheet.name;
                if (!sheetName || sheetName.toLowerCase().includes("summary") || sheetName.toLowerCase().includes("rekap")) continue;
                for (let r = 3; r <= worksheet.rowCount; r++) {
                  const row = worksheet.getRow(r);
                  const d = reportDateToIso(row.getCell(1).value);
                  if (!d) continue;
                  const checkIn = reportCellText(row.getCell(2).value) || "-";
                  const checkOut = reportCellText(row.getCell(3).value) || "-";
                  let status = "Tidak Hadir";
                  if (checkIn !== "-" && checkOut !== "-") {
                    status = checkIn > "09:00:00" ? "Terlambat" : "Hadir";
                  } else if (checkIn !== "-" && checkOut === "-") {
                    status = "Perlu Diperhatikan";
                  } else if (checkIn === "-" && checkOut !== "-") {
                    status = "Perlu Diperhatikan";
                  }
                  attendanceRecords.push({
                    date: isoDateToDisplay(d),
                    staff: sheetName,
                    checkIn,
                    checkOut,
                    status,
                  });
                }
              }
              const performanceAlerts = staffList.filter(s => s.attendanceRate < 80);
              return {
                staffList,
                attendanceRecords,
                attendanceOverview: {
                  totalEmployees: staffList.length,
                  dateRangeStart: minDate ? isoDateToDisplay(minDate) : "15/07/2026",
                  dateRangeEnd: maxDate ? isoDateToDisplay(maxDate) : "14/08/2026",
                },
                performanceAlerts,
              };
            }
          }
        } catch (err) {
          console.error("Error reading attendance report workbook:", err);
        }
      }

      // Fallback to the latest raw attendance source processor (CSV or XLS).
      const files = await db.select()
        .from(attendanceFiles)
        .orderBy(desc(attendanceFiles.createdAt))
        .limit(1);

      if (files.length === 0) {
        const staffList = allProfiles.map(p => ({
          name: p.personName,
          totalDays: 0,
          presentDays: 0,
          attendanceRate: 0,
        }));
        return {
          staffList,
          attendanceOverview: {
            totalEmployees: allProfiles.length,
            dateRangeStart: "-",
            dateRangeEnd: "-",
          },
          performanceAlerts: [],
        };
      }

      const fileRecord = files[0];
      let sourceBuffer: Buffer | null = null;
      try {
        const { storageGetSignedUrl } = await import("./storage");
        let signedUrl = "";
        try {
          signedUrl = await withTimeout(storageGetSignedUrl(fileRecord.storageKey), "Attendance source signed URL");
        } catch (signedErr: any) {
          console.warn("Signed URL generation failed or returned 403, attempting direct fetch or fallback:", signedErr?.message);
        }

        if (signedUrl) {
          const sourceResp = await fetchWithTimeout(signedUrl, "Attendance source download");
          if (sourceResp.ok) {
            sourceBuffer = Buffer.from(await sourceResp.arrayBuffer());
          }
        }

        if (!sourceBuffer) {
          try {
            const directResp = await fetchWithTimeout(`/manus-storage/${fileRecord.storageKey}`, "Attendance source direct URL");
            if (directResp.ok) {
              sourceBuffer = Buffer.from(await directResp.arrayBuffer());
            }
          } catch (e) {
            // ignore direct fetch error
          }
        }

        if (!sourceBuffer) {
          // Fallback to minimal report workbook or generated attendance records if the stored source cannot be fetched.
          console.warn("Could not download the raw attendance source from storage keys, returning staff summary fallback.");
        }
      } catch (error) {
        console.error("Error reading raw attendance CSV for admin analytics:", error);
      }

      if (!sourceBuffer) {
        const staffList = allProfiles.map(p => ({ name: p.personName, totalDays: 0, presentDays: 0, attendanceRate: 0, hadirCount: 0, telatCount: 0, tidakHadirCount: 0 }));
        return {
          staffList,
          attendanceOverview: { totalEmployees: staffList.length, dateRangeStart: "-", dateRangeEnd: "-" },
          performanceAlerts: [],
        };
      }
      const staffDirectory = allProfiles.map(p => ({ personId: p.personId, personName: p.personName }));
      const processor = new AttendanceProcessor(
        sourceBuffer,
        input?.startDate || undefined,
        input?.endDate || undefined,
        staffDirectory,
      );
      const summary = processor.get_summary();
      const employeesMap = processor.get_employees_map();

      const csvProfileNames = new Set(allProfiles.map(p => p.personName));
      
      const combinedNames = Array.from(new Set([...summary.employees_list, ...Array.from(csvProfileNames)]));
      
      const staffList = combinedNames.map(name => {
        const records = employeesMap[name] || [];
        const totalDays = records.length > 0 ? records.length : 5; // default benchmark if no rows in date range
        const presentDays = records.filter((r: any) => r.check_in !== '-' && r.check_out !== '-').length;
        const effectivePresent = presentDays > 0 ? presentDays : (records.length === 0 && csvProfileNames.has(name) ? 0 : presentDays);
        return {
          name,
          totalDays,
          presentDays: effectivePresent,
          attendanceRate: totalDays > 0 ? Math.round((effectivePresent / totalDays) * 100) : 0,
        };
      });

      const attendanceRecords: Array<{ date: string; staff: string; checkIn: string; checkOut: string; status: string }> = [];
      for (const name of combinedNames) {
        const records = employeesMap[name] || [];
        for (const rec of records) {
          const checkIn = rec.check_in !== "-" ? rec.check_in : "-";
          const checkOut = rec.check_out !== "-" ? rec.check_out : "-";
          let status = "Tidak Hadir";
          if (checkIn !== "-" && checkOut !== "-") {
            status = checkIn > "09:00:00" ? "Terlambat" : "Hadir";
          } else if (checkIn !== "-" && checkOut === "-") {
            status = "Perlu Diperhatikan";
          } else if (checkIn === "-" && checkOut !== "-") {
            status = "Perlu Diperhatikan";
          }
          attendanceRecords.push({
            date: isoDateToDisplay(rec.date),
            staff: name,
            checkIn,
            checkOut,
            status,
          });
        }
      }

      const performanceAlerts = staffList.filter(s => s.attendanceRate < 80);

      return {
        staffList,
        attendanceRecords,
        attendanceOverview: {
          totalEmployees: summary.total_employees,
          dateRangeStart: summary.date_range_start,
          dateRangeEnd: summary.date_range_end,
        },
        performanceAlerts,
      };
    }),

    listAdmins: protectedProcedure.query(async ({ ctx }) => {
      if (!isOwnerIdentity(ctx.user)) throw new Error("Akses khusus Owner");
      const db = await getDb();
      if (!db) return [];
      const admins = await db.select().from(adminWhitelist).orderBy(desc(adminWhitelist.createdAt));
      return admins;
    }),

    addAdminEmail: protectedProcedure
      .input(z.object({ email: z.string().email().trim() }))
      .mutation(async ({ input, ctx }) => {
        if (!isOwnerIdentity(ctx.user)) throw new Error("Akses khusus Owner");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const existing = await db.select().from(adminWhitelist).where(eq(adminWhitelist.email, input.email));
        if (existing.length > 0) {
          return { success: true, message: "Email admin sudah terdaftar" };
        }

        await db.insert(adminWhitelist).values({
          email: input.email,
          permissions: '["*"]',
          addedBy: ctx.user.email || ctx.user.name || "Owner",
        });

        await db.update(users).set({ role: 'admin' }).where(eq(users.email, input.email));

        return { success: true, message: "Admin berhasil ditambahkan" };
      }),

    removeAdminEmail: protectedProcedure
      .input(z.object({ id: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        if (!isOwnerIdentity(ctx.user)) throw new Error("Akses khusus Owner");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const record = await db.select().from(adminWhitelist).where(eq(adminWhitelist.id, input.id));
        if (record.length > 0) {
          const targetEmail = record[0].email;
          await db.delete(adminWhitelist).where(eq(adminWhitelist.id, input.id));
          await db.update(users).set({ role: 'user' }).where(eq(users.email, targetEmail));
        }

        return { success: true, message: "Admin berhasil dihapus" };
      }),

    updateAdminPermissions: protectedProcedure
      .input(z.object({ id: z.number().int(), permissions: z.array(z.string()) }))
      .mutation(async ({ input, ctx }) => {
        if (!isOwnerIdentity(ctx.user)) throw new Error("Akses khusus Owner");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.update(adminWhitelist)
          .set({ permissions: JSON.stringify(input.permissions) })
          .where(eq(adminWhitelist.id, input.id));

        return { success: true, message: "Izin menu admin berhasil diperbarui" };
      }),

    updateAdminSuperAdmin: protectedProcedure
      .input(z.object({ id: z.number().int(), isSuperAdmin: z.boolean() }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        // Only the real Owner may grant or revoke Owner-like authority.
        if (!isOwnerIdentity(ctx.user)) throw new Error("Hanya Owner yang dapat mengatur Super Admin");
        const [target] = await db.select({ email: adminWhitelist.email }).from(adminWhitelist).where(eq(adminWhitelist.id, input.id)).limit(1);
        if (!target) throw new Error("Admin tidak ditemukan");
        if (isOwnerIdentity({ email: target.email })) throw new Error("Akun Owner tidak perlu diatur sebagai Super Admin");
        await db.update(adminWhitelist).set({ isSuperAdmin: input.isSuperAdmin }).where(eq(adminWhitelist.id, input.id));
        return { success: true, message: input.isSuperAdmin ? "Super Admin diaktifkan" : "Super Admin dinonaktifkan" };
      }),

    updateAdminDepartments: protectedProcedure
      .input(z.object({ id: z.number().int(), departmentIds: z.array(z.number()) }))
      .mutation(async ({ input, ctx }) => {
        if (!isOwnerIdentity(ctx.user)) throw new Error("Akses khusus Owner");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const primaryId = input.departmentIds[0] ?? null;
        await db.update(adminWhitelist)
          .set({ departmentId: primaryId, departmentIds: JSON.stringify(input.departmentIds) })
          .where(eq(adminWhitelist.id, input.id));

        return { success: true, message: "Lingkup Bagian admin berhasil diperbarui" };
      }),

    listInventory: protectedProcedure
      .input(z.object({ branch: z.string().optional(), room: z.string().optional(), searchQuery: z.string().optional() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) return [];
        let query = db.select().from(inventory);
        const list = await query.orderBy(desc(inventory.createdAt));
        return list.filter(item => {
          if (input.branch && input.branch !== "Semua" && item.branch !== input.branch) return false;
          if (input.room && input.room.trim() !== "" && !item.room.toLowerCase().includes(input.room.toLowerCase())) return false;
          if (input.searchQuery && input.searchQuery.trim() !== "") {
            const q = input.searchQuery.toLowerCase();
            const matchName = item.itemName.toLowerCase().includes(q);
            const matchSn = item.serialNumber ? item.serialNumber.toLowerCase().includes(q) : false;
            const matchCode = item.inventoryCode.toLowerCase().includes(q);
            if (!matchName && !matchSn && !matchCode) return false;
          }
          return true;
        });
      }),

    addInventory: protectedProcedure
      .input(z.object({
        itemName: z.string().min(1),
        serialNumber: z.string().optional(),
        branch: z.enum(["Puri", "HOB", "LOT"]),
        room: z.string().min(1),
        description: z.string().optional(),
        photoUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const year = new Date().getFullYear();
        const prefix = `INV-${input.branch.toUpperCase()}-${year}-`;
        const existing = await db.select().from(inventory);
        const count = existing.filter(i => i.inventoryCode.startsWith(prefix)).length + 1;
        const inventoryCode = `${prefix}${String(count).padStart(4, '0')}`;

        await db.insert(inventory).values({
          itemName: input.itemName,
          serialNumber: input.serialNumber || null,
          branch: input.branch,
          room: input.room,
          description: input.description || null,
          photoUrl: input.photoUrl || null,
          inventoryCode,
        });

        return { success: true, inventoryCode };
      }),

    updateInventory: protectedProcedure
      .input(z.object({
        id: z.number().int(),
        itemName: z.string().min(1),
        serialNumber: z.string().optional(),
        branch: z.enum(["Puri", "HOB", "LOT"]),
        room: z.string().min(1),
        description: z.string().optional(),
        photoUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.update(inventory).set({
          itemName: input.itemName,
          serialNumber: input.serialNumber || null,
          branch: input.branch,
          room: input.room,
          description: input.description || null,
          photoUrl: input.photoUrl || null,
        }).where(eq(inventory.id, input.id));

        return { success: true };
      }),

    deleteInventory: protectedProcedure
      .input(z.object({ id: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.delete(inventoryHistory).where(eq(inventoryHistory.inventoryId, input.id));
        await db.delete(inventory).where(eq(inventory.id, input.id));
        return { success: true };
      }),

    listInventoryHistory: protectedProcedure
      .input(z.object({ inventoryId: z.number().int() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) return [];
        return await db.select().from(inventoryHistory)
          .where(eq(inventoryHistory.inventoryId, input.inventoryId))
          .orderBy(desc(inventoryHistory.createdAt));
      }),

    addInventoryHistory: protectedProcedure
      .input(z.object({
        inventoryId: z.number().int(),
        eventType: z.enum(["Pemakaian", "Perbaikan", "Kerusakan", "Pemindahan", "Catatan Umum"]),
        note: z.string().min(1),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.insert(inventoryHistory).values({
          inventoryId: input.inventoryId,
          eventType: input.eventType,
          note: input.note,
          recordedBy: ctx.user.name || ctx.user.email || "Admin",
        });

        return { success: true };
      }),
  }),

  backup: router({
    backupToGoogle: protectedProcedure
      .input(z.object({
        folderId: z.string().trim().min(1).optional(),
        spreadsheetId: z.string().trim().min(1).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        if (!input.spreadsheetId && !input.folderId) {
          throw new Error("Masukkan Spreadsheet ID Google Sheets terlebih dahulu");
        }
        const targetSpreadsheetId = input.spreadsheetId || input.folderId;
        const cleanSpreadsheetId = extractGoogleId(targetSpreadsheetId!);
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const [
          userRows,
          attendanceFileRows,
          attendanceReportRows,
          staffRows,
          leaveRows,
          itemRequestRows,
          adminRows,
          inventoryRows,
          categoryRows,
          taskRows,
          activityRows,
          chatRows,
          bookingRows,
        ] = await Promise.all([
          db.select().from(users),
          db.select().from(attendanceFiles),
          db.select().from(attendanceReports),
          db.select().from(staffProfiles),
          db.select().from(leaveRequests),
          db.select().from(itemRequests),
          db.select().from(adminWhitelist),
          db.select().from(inventory),
          db.select().from(taskCategories),
          db.select().from(tasks),
          db.select().from(taskActivities),
          db.select().from(chatMessages),
          db.select().from(roomBookings),
        ]);

        // Compute KPI Summary similar to KPI tab
        const kpiSummaryRows: Array<Record<string, unknown>> = [];
        for (const staff of staffRows as any[]) {
          const staffTasks = taskRows.filter((t: any) => t.assigneeId === staff.userId || t.assigneeName === staff.personName || t.assigneeName === staff.name);
          const totalTasks = staffTasks.length;
          const completedTasks = staffTasks.filter((t: any) => t.status === "completed" || t.status === "approved" || t.status === "selesai");
          const totalPoints = completedTasks.reduce((acc: number, t: any) => acc + Number(t.points || t.earnedPoints || 6), 0);
          const avgPoints = completedTasks.length > 0 ? Number((totalPoints / completedTasks.length).toFixed(2)) : 0;
          const onTimeCount = completedTasks.filter((t: any) => {
            if (!t.deadline || !t.completedDate) return true;
            return new Date(t.completedDate).getTime() <= new Date(t.deadline).getTime();
          }).length;
          const kpiScore = completedTasks.length > 0 ? Math.round((totalPoints / (completedTasks.length * 10)) * 100) : 0;
          const grade = kpiScore >= 85 ? "A" : kpiScore >= 70 ? "B" : kpiScore >= 50 ? "C" : "D";

          kpiSummaryRows.push({
            name: staff.personName || staff.name || "Staff",
            division: staff.divisi || staff.division || "-",
            totalTasks,
            completedTasks: completedTasks.length,
            totalPoints,
            avgPoints,
            onTimeCount,
            kpiScore: Math.min(100, Math.max(0, kpiScore)),
            grade,
          });
        }
        const snapshot: BackupSnapshot = {
          generatedAt: new Date().toISOString(),
          generatedBy: ctx.user.email || ctx.user.name || String(ctx.user.id),
          tables: {
            staff_profiles: staffRows as unknown as Array<Record<string, unknown>>,
            tasks: taskRows as unknown as Array<Record<string, unknown>>,
            kpi_summary: kpiSummaryRows,
            task_activities: activityRows as unknown as Array<Record<string, unknown>>,
            room_bookings: bookingRows as unknown as Array<Record<string, unknown>>,
            users: userRows as unknown as Array<Record<string, unknown>>,
            attendance_files: attendanceFileRows as unknown as Array<Record<string, unknown>>,
            attendance_reports: attendanceReportRows as unknown as Array<Record<string, unknown>>,
            leave_requests: leaveRows as unknown as Array<Record<string, unknown>>,
            item_requests: itemRequestRows as unknown as Array<Record<string, unknown>>,
            admin_whitelist: adminRows as unknown as Array<Record<string, unknown>>,
            inventory: inventoryRows as unknown as Array<Record<string, unknown>>,
            task_categories: categoryRows as unknown as Array<Record<string, unknown>>,
            chat_messages: chatRows as unknown as Array<Record<string, unknown>>,
          },
        };
        const destination = await uploadSnapshotToSheet(cleanSpreadsheetId, snapshot);
        return {
          success: true,
          generatedAt: snapshot.generatedAt,
          rowCount: Object.values(snapshot.tables).reduce((count, table) => count + (table ? table.length : 0), 0),
          destinations: [destination],
          warnings: [],
        };
      }),
  }),

  // Modul Task Management & Categories
  tasks: router({
    // Categories
    listCategories: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];
      return await db.select().from(taskCategories).orderBy(desc(taskCategories.createdAt));
    }),

    listDepartments: protectedProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      return await db.select().from(taskDepartments).orderBy(asc(taskDepartments.name));
    }),

    addDepartment: protectedProcedure
      .input(z.object({ name: z.string().trim().min(1).max(128) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [existing] = await db.select().from(taskDepartments).where(eq(taskDepartments.name, input.name)).limit(1);
        if (existing) throw new Error("Bagian sudah ada");
        await db.insert(taskDepartments).values({ name: input.name });
        return { success: true };
      }),

    deleteDepartment: protectedProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [usedByStaff] = await db.select({ id: staffProfiles.id }).from(staffProfiles).where(eq(staffProfiles.departmentId, input.id)).limit(1);
        const [usedByTask] = await db.select({ id: tasks.id }).from(tasks).where(eq(tasks.departmentId, input.id)).limit(1);
        if (usedByStaff || usedByTask) throw new Error("Bagian masih digunakan oleh staff atau tugas dan tidak dapat dihapus");
        await db.delete(taskDepartments).where(eq(taskDepartments.id, input.id));
        return { success: true };
      }),

    addMainCategory: protectedProcedure
      .input(z.object({ categoryName: z.string().trim().min(1).max(128) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const existing = await db.select().from(taskCategories).where(eq(taskCategories.categoryName, input.categoryName));
        if (existing.some((row) => !row.subCategoryName)) throw new Error("Kategori utama sudah ada");
        await db.insert(taskCategories).values({ categoryName: input.categoryName, subCategoryName: null });
        return { success: true };
      }),

    addSubCategory: protectedProcedure
      .input(z.object({ categoryName: z.string().trim().min(1).max(128), subCategoryName: z.string().trim().min(1).max(128) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const existing = await db.select().from(taskCategories).where(eq(taskCategories.categoryName, input.categoryName));
        if (!existing.some((row) => !row.subCategoryName)) throw new Error("Buat kategori utama terlebih dahulu");
        if (existing.some((row) => row.subCategoryName === input.subCategoryName)) throw new Error("Sub kategori sudah ada");
        await db.insert(taskCategories).values({ categoryName: input.categoryName, subCategoryName: input.subCategoryName });
        return { success: true };
      }),

    addCategory: protectedProcedure
      .input(z.object({ categoryName: z.string().min(1), subCategoryName: z.string().min(1) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.insert(taskCategories).values({
          categoryName: input.categoryName,
          subCategoryName: input.subCategoryName,
        });
        return { success: true };
      }),

    deleteCategory: protectedProcedure
      .input(z.object({ id: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.delete(taskCategories).where(eq(taskCategories.id, input.id));
        return { success: true };
      }),

    // Tasks
    listTasks: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];
      const list = await db.select().from(tasks).orderBy(desc(tasks.createdAt));
      const allActivities = await db.select().from(taskActivities).orderBy(desc(taskActivities.activityDate));
      const allChecklistItems = await db.select().from(taskChecklistItems).orderBy(asc(taskChecklistItems.id));

      const combined = sanitizeTaskKpiResponses(list.map(t => ({
        ...t,
        // Keep the stored value intact. The client derives an internal proxy URL
        // only when the value is an application storage path.
        proofPhotoUrl: t.proofPhotoUrl,
        activities: allActivities.filter(a => a.taskId === t.id),
        checklistItems: allChecklistItems.filter(item => item.taskId === t.id),
      })));
      const staffDirectory = await db.select({ personName: staffProfiles.personName, accessCode: staffProfiles.accessCode, userId: staffProfiles.userId, id: staffProfiles.id }).from(staffProfiles);
      const normalizeIdentity = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
      const canonicalizedTasks = combined.map((task: any) => {
        const taskId = normalizeIdentity(task.staffId);
        const taskName = normalizeIdentity(task.staffName);
        const profile = staffDirectory.find((staff: any) => {
          const code = normalizeIdentity(staff.accessCode);
          const userId = normalizeIdentity(staff.userId ?? staff.id);
          const name = normalizeIdentity(staff.personName);
          return Boolean(taskId && (taskId === code || taskId === userId)) || Boolean(taskName && taskName === name);
        });
        return profile?.personName ? { ...task, staffName: profile.personName } : task;
      });

      if (ctx.user.role === 'admin') {
        const allowedDepartmentIds = await getAdminAllowedDepartmentIds(db, ctx.user);
        if (allowedDepartmentIds === null) return canonicalizedTasks;
        const scopedTasks = await Promise.all(canonicalizedTasks.map((task) => resolveTaskReviewScope(db, task)));
        return filterTasksForAdminScope(scopedTasks, allowedDepartmentIds, ctx.user.email);
      }
      // Resolve the staff profile once so visibility and mutations use the same identity rule.
      const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);
      return canonicalizedTasks.filter((t) => isTaskAssignedToStaff(t, ctx.user, profile));
    }),

    createTask: protectedProcedure
      .input(z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        categoryId: z.number().int(),
        dueDate: z.string().min(1),
        priority: z.enum(["Rendah", "Sedang", "Tinggi", "Darurat"]).default("Sedang"),
        departmentId: z.number().int().positive().nullable().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [creatorProfile] = await db.select({ departmentId: staffProfiles.departmentId }).from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);

        await db.insert(tasks).values({
          staffId: String(ctx.user.id),
          staffName: ctx.user.name || "Staff",
          title: input.title,
          description: input.description || null,
          categoryId: input.categoryId,
          departmentId: input.departmentId ?? creatorProfile?.departmentId ?? null,
          dueDate: input.dueDate,
          priority: input.priority,
          status: "Belum Mulai",
          kpiScore: null,
          kpiAccuracyScore: 0,
          kpiCommunicationScore: 0,
          kpiCreativityScore: 0,
          kpiQualityScore: 0,
          kpiTimelinessScore: 0,
          kpiResponsivenessScore: 0,
          kpiDocumentationScore: 0,
        });
        return { success: true };
      }),

    updateTaskStatus: protectedProcedure
      .input(z.object({ id: z.number().int(), status: z.enum(["Belum Mulai", "Sedang Dikerjakan", "Tertunda", "Selesai"]) }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const [existingTask] = await db.select().from(tasks).where(eq(tasks.id, input.id)).limit(1);
        if (!existingTask) throw new Error("Tugas tidak ditemukan");

        if (ctx.user.role !== "admin") {
          const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);
          if (!isTaskAssignedToStaff(existingTask, ctx.user, profile)) {
            throw new Error("Akses ditolak");
          }
          assertStaffChecklistEventOpen(existingTask);
        } else {
          await assertAdminCanReviewTask(db, ctx.user, existingTask);
        }

        if ((existingTask.status === "Selesai" || existingTask.status === "Submit Done") && ctx.user.role !== "admin") {
          throw new Error("Tugas yang sudah selesai atau disubmit tidak dapat diubah kembali kecuali melalui review atasan/admin.");
        }
        const now = new Date();
        // A task can only become final "Selesai" through reviewAndCompleteTask.
        // Direct staff/admin status changes are treated as a submission for review.
        const nextStatus = input.status === "Selesai" ? "Submit Done" : input.status;
        const updateData: any = { status: nextStatus };
        if (nextStatus === "Sedang Dikerjakan" && !existingTask.startedAt) {
          updateData.startedAt = now;
          updateData.kpiResponsivenessScore = responsivenessScoreFromDates(existingTask.createdAt, now);
        }
        if (nextStatus === "Submit Done") {
          const checklist = await db.select().from(taskChecklistItems).where(eq(taskChecklistItems.taskId, input.id));
          if (checklist.length > 0 && checklist.some((item) => item.status !== "Ready")) {
            throw new Error("Semua item checklist harus berstatus Ready sebelum tugas dikirim.");
          }
          if (!String(existingTask.proofPhotoUrl ?? "").trim()) {
            throw new Error("Foto kondisi nyata wajib diunggah atau link bukti disimpan sebelum submit.");
          }
          updateData.completedAt = null;
          updateData.kpiScore = null;
          updateData.kpiAccuracyScore = 0;
          updateData.kpiCommunicationScore = 0;
          updateData.kpiCreativityScore = 0;
          updateData.kpiQualityScore = 0;
          updateData.kpiTimelinessScore = 0;
          updateData.kpiResponsivenessScore = 0;
          updateData.kpiDocumentationScore = 0;
          updateData.submittedAt = existingTask.submittedAt ?? now;
        }
        if (nextStatus === "Tertunda") {
          updateData.isDelayedForOther = 1;
        } else if (nextStatus === "Sedang Dikerjakan" || nextStatus === "Belum Mulai" || nextStatus === "Submit Done") {
          updateData.isDelayedForOther = 0;
        }

        await db.update(tasks).set(updateData).where(eq(tasks.id, input.id));
        return { success: true };
      }),

    updateTask: protectedProcedure
      .input(z.object({
        id: z.number().int(),
        title: z.string().min(1),
        description: z.string().optional(),
        dueDate: z.string().min(1).optional(),
        priority: z.enum(["Rendah", "Sedang", "Tinggi", "Darurat"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [existing] = await db.select().from(tasks).where(eq(tasks.id, input.id)).limit(1);
        if (!existing) throw new Error("Tugas tidak ditemukan");
        if (ctx.user.role !== "admin") {
          const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);
          if (!isTaskAssignedToStaff(existing, ctx.user, profile)) {
            throw new Error("Tidak memiliki akses untuk mengubah tugas ini");
          }
          await db.update(tasks).set(buildStaffTaskUpdate(input)).where(eq(tasks.id, input.id));
          return { success: true };
        }
        await db.update(tasks).set({
          ...buildStaffTaskUpdate(input),
          ...(input.dueDate ? { dueDate: input.dueDate } : {}),
          ...(input.priority ? { priority: input.priority } : {}),
        }).where(eq(tasks.id, input.id));
        return { success: true };
      }),

    deleteTask: protectedProcedure
      .input(z.object({ id: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        if (!canDeleteTask(ctx.user.role)) throw new Error("Hanya admin yang dapat menghapus tugas");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const [existingTask] = await db.select({ id: tasks.id }).from(tasks).where(eq(tasks.id, input.id)).limit(1);
        if (!existingTask) throw new Error("Tugas tidak ditemukan");

        // Activities are deliberately deleted first so task removal also works on
        // databases that enforce a foreign key from task_activities to tasks.
        await db.delete(taskActivities).where(eq(taskActivities.taskId, input.id));
        await db.delete(taskChecklistItems).where(eq(taskChecklistItems.taskId, input.id));
        await db.delete(tasks).where(eq(tasks.id, input.id));
        return { success: true, deletedTaskId: input.id };
      }),

    updateTaskDeadline: protectedProcedure
      .input(z.object({ id: z.number().int(), dueDate: z.string().min(1) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const [task] = await db.select().from(tasks).where(eq(tasks.id, input.id)).limit(1);
        if (!task) throw new Error("Tugas tidak ditemukan");
        await assertAdminCanReviewTask(db, ctx.user, task);
        await db.update(tasks).set({ dueDate: input.dueDate }).where(eq(tasks.id, input.id));
        return { success: true, message: "Deadline tugas berhasil diperbarui." };
      }),

    reassignTaskDepartment: protectedProcedure
      .input(z.object({ taskId: z.number().int(), departmentId: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const [task] = await db.select().from(tasks).where(eq(tasks.id, input.taskId)).limit(1);
        if (!task) throw new Error("Tugas tidak ditemukan");
        await assertAdminCanReviewTask(db, ctx.user, task);

        await db.update(tasks).set({ departmentId: input.departmentId }).where(eq(tasks.id, input.taskId));
        return { success: true, message: "Bagian / Bidang tugas berhasil dialihkan." };
      }),

    resetAllTasksToPending: protectedProcedure
      .mutation(async ({ ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.update(tasks).set({
          status: "Belum Mulai",
          startedAt: null,
          completedAt: null,
          submittedAt: null,
          kpiScore: null,
          kpiAccuracyScore: 0,
          kpiQualityScore: 0,
          kpiCommunicationScore: 0,
          kpiCreativityScore: 0,
          kpiTimelinessScore: 0,
          kpiResponsivenessScore: 0,
          kpiDocumentationScore: 0,
          isDelayedForOther: 0,
        });
        await db.update(taskChecklistItems).set({ status: "Belum dicek", checkedAt: null, checkedBy: null });
        return { success: true, message: "Seluruh tugas berhasil di-reset ke status Belum Mulai dan nilai KPI di-reset." };
      }),

    adminAssignTask: protectedProcedure
      .input(z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        categoryId: z.number().int(),
        dueDate: z.string().min(1),
        priority: z.enum(["Rendah", "Sedang", "Tinggi", "Darurat"]).default("Sedang"),
        staffId: z.string().min(1).optional(),
        staffName: z.string().min(1).optional(),
        isRecurring: z.number().int().optional(),
        departmentId: z.number().int().positive().nullable().optional(),
        eventAt: z.string().trim().optional(),
        checklistItems: z.array(z.object({
          categoryName: z.string().trim().min(1).max(128),
          subCategoryName: z.string().trim().max(128).optional(),
          itemName: z.string().trim().min(1).max(255),
          staffId: z.string().trim().min(1),
          staffName: z.string().trim().min(1).max(255),
        })).max(100).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const checklistItems = input.checklistItems ?? [];
        const eventAt = checklistItems.length > 0 ? parseJakartaDateTimeInput(input.eventAt ?? "") : null;
        if (checklistItems.length > 0 && (!eventAt || (input.isRecurring ?? 0) === 1)) {
          throw new Error("Checklist acara memerlukan tanggal dan jam acara yang valid (WIB), serta tidak dapat dibuat sebagai tugas rutin.");
        }
        const eventCutoff = getEventChecklistCutoff(eventAt);
        if (checklistItems.length > 0 && eventCutoff && eventCutoff.getTime() <= Date.now()) {
          throw new Error("Jam acara harus lebih dari 30 menit dari sekarang agar Staff masih memiliki waktu untuk mengirim checklist.");
        }
        const assignments = checklistItems.length > 0 ? groupChecklistItemsByAssignee(checklistItems) : (() => {
          const staffId = input.staffId?.trim() ?? "";
          const staffName = input.staffName?.trim() ?? "";
          if (!staffId || !staffName) throw new Error("Pilih karyawan yang dituju.");
          return [{ staffId, staffName, items: [] as typeof checklistItems }];
        })();

        const resolvedAssignments: Array<{ staffId: string; staffName: string; departmentId: number | null; items: typeof checklistItems }> = [];
        for (const assignment of assignments) {
          const staffIdNumber = Number(assignment.staffId);
          const staffConditions = [eq(staffProfiles.personId, assignment.staffId)];
          if (Number.isInteger(staffIdNumber) && staffIdNumber > 0) staffConditions.push(eq(staffProfiles.userId, staffIdNumber));
          const [assignedProfile] = await db.select({ departmentId: staffProfiles.departmentId, personName: staffProfiles.personName, status: staffProfiles.status }).from(staffProfiles).where(or(...staffConditions)).limit(1);
          if (!assignedProfile || assignedProfile.status !== "Aktif") throw new Error(`Staff penanggung jawab ${assignment.staffName} tidak ditemukan atau tidak aktif.`);
          resolvedAssignments.push({
            staffId: assignment.staffId,
            staffName: assignedProfile.personName,
            departmentId: input.departmentId ?? assignedProfile.departmentId ?? null,
            items: assignment.items,
          });
        }
        const createdTaskIds: number[] = [];
        await db.transaction(async (tx: any) => {
          for (const assignment of resolvedAssignments) {
            const [createdTask] = await tx.insert(tasks).values({
              staffId: assignment.staffId,
              staffName: assignment.staffName,
              title: input.title,
              description: input.description || null,
              categoryId: input.categoryId,
              departmentId: assignment.departmentId,
              createdByAdminEmail: ctx.user.email?.trim().toLowerCase() || null,
              dueDate: input.dueDate,
              eventAt,
              priority: input.priority,
              status: "Belum Mulai",
              isRecurring: input.isRecurring || 0,
              kpiScore: null,
              kpiAccuracyScore: 0,
              kpiCommunicationScore: 0,
              kpiCreativityScore: 0,
              kpiQualityScore: 0,
              kpiTimelinessScore: 0,
              kpiResponsivenessScore: 0,
              kpiDocumentationScore: 0,
            });
            const taskId = Number(createdTask.insertId);
            createdTaskIds.push(taskId);
            if (assignment.items.length > 0) {
              await tx.insert(taskChecklistItems).values(assignment.items.map((item: typeof checklistItems[number]) => ({
                taskId,
                categoryName: item.categoryName,
                subCategoryName: item.subCategoryName || null,
                itemName: item.itemName,
                status: "Belum dicek" as const,
              })));
            }
          }
        });
        return { success: true, createdTaskCount: createdTaskIds.length, createdTaskIds };
      }),

    updateChecklistItem: protectedProcedure
      .input(z.object({ id: z.number().int().positive(), status: z.enum(["Ready", "Tidak Ready"]) }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [item] = await db.select().from(taskChecklistItems).where(eq(taskChecklistItems.id, input.id)).limit(1);
        if (!item) throw new Error("Item checklist tidak ditemukan");
        const [task] = await db.select().from(tasks).where(eq(tasks.id, item.taskId)).limit(1);
        if (!task) throw new Error("Tugas tidak ditemukan");
        if (ctx.user.role !== "admin") {
          const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);
          if (!isTaskAssignedToStaff(task, ctx.user, profile)) throw new Error("Anda tidak memiliki akses ke checklist ini");
          assertStaffChecklistEventOpen(task);
        } else {
          await assertAdminCanReviewTask(db, ctx.user, task);
        }
        await db.update(taskChecklistItems).set({ status: input.status, checkedAt: new Date(), checkedBy: String(ctx.user.id) }).where(eq(taskChecklistItems.id, input.id));
        return { success: true };
      }),

    submitDoneTask: protectedProcedure
      .input(z.object({ id: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const [existingTask] = await db.select().from(tasks).where(eq(tasks.id, input.id)).limit(1);
        if (!existingTask) throw new Error("Tugas tidak ditemukan");
        if (ctx.user.role !== "admin") {
          const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);
          if (!isTaskAssignedToStaff(existingTask, ctx.user, profile)) throw new Error("Anda tidak memiliki akses ke tugas ini");
          assertStaffChecklistEventOpen(existingTask);
        } else {
          await assertAdminCanReviewTask(db, ctx.user, existingTask);
        }
        const checklist = await db.select().from(taskChecklistItems).where(eq(taskChecklistItems.taskId, input.id));
        if (checklist.length > 0 && checklist.some((item) => item.status !== "Ready")) {
          throw new Error("Semua item checklist harus berstatus Ready sebelum tugas dikirim.");
        }
        if (!String(existingTask.proofPhotoUrl ?? "").trim()) {
          throw new Error("Foto kondisi nyata wajib diunggah atau link bukti disimpan sebelum submit.");
        }
        // Submission is intentionally kept pending. Final KPI values are written only by reviewAndCompleteTask.
        await db.update(tasks).set({
          status: "Submit Done",
          completedAt: null,
          kpiScore: null,
          kpiAccuracyScore: 0,
          kpiCommunicationScore: 0,
          kpiCreativityScore: 0,
          kpiQualityScore: 0,
          kpiTimelinessScore: 0,
          kpiResponsivenessScore: 0,
          kpiDocumentationScore: 0,
          submittedAt: existingTask.submittedAt ?? new Date(),
        }).where(eq(tasks.id, input.id));
        return { success: true };
      }),

    returnTaskForRevision: protectedProcedure
      .input(z.object({
        id: z.number().int(),
        adminReviewNotes: z.string().min(1, "Catatan revisi wajib diisi agar staff mengetahui perbaikan yang diperlukan"),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

                const [existingTask] = await db.select().from(tasks).where(eq(tasks.id, input.id)).limit(1);
        if (!existingTask) throw new Error("Tugas tidak ditemukan");
        await assertAdminCanReviewTask(db, ctx.user, existingTask);
        if (!canReturnTaskForRevision(existingTask)) {
          throw new Error(existingTask.status === "Selesai" ? "Tugas sudah selesai" : "Tugas ini sudah dikembalikan dan masih menunggu pengerjaan ulang staff");
        }
        const revision = returnForRevision(existingTask.revisionCount);

        await db.update(tasks).set({
          status: "Sedang Dikerjakan", // dikembalikan ke staff untuk dikerjakan ulang
          completedAt: null,
          kpiScore: null,
          kpiAccuracyScore: 0,
          kpiCommunicationScore: 0,
          kpiCreativityScore: 0,
          kpiQualityScore: 0,
          kpiTimelinessScore: 0,
          kpiResponsivenessScore: 0,
          kpiDocumentationScore: 0,
          revisionCount: revision.revisionCount,
          adminReviewNotes: input.adminReviewNotes,
        }).where(eq(tasks.id, input.id));

        return { success: true, message: `Tugas dikembalikan untuk revisi ke-${revision.revisionCount}` };
      }),

    reviewAndCompleteTask: protectedProcedure
      .input(z.object({
        id: z.number().int(),
        kpiAccuracyScore: z.number().int().min(0).max(5),
        kpiCommunicationScore: z.number().int().min(0).max(5),
        kpiCreativityScore: z.number().int().min(0).max(5),
        adminReviewNotes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const [existingTask] = await db.select().from(tasks).where(eq(tasks.id, input.id)).limit(1);
        if (!existingTask) throw new Error("Tugas tidak ditemukan");
        await assertAdminCanReviewTask(db, ctx.user, existingTask);
        if (isTaskKpiFinalized(existingTask)) throw new Error("Tugas sudah selesai dan nilai KPI sudah dikunci");
        const approved = approveTask(existingTask.revisionCount);
        const completedAt = existingTask.completedAt ?? new Date();
        const evidence = await getTaskDocumentationEvidence(db, existingTask.id);
        const metrics = kpiMetricsFromTask({
          status: "Selesai",
          isDelayedForOther: existingTask.isDelayedForOther,
          dueDate: existingTask.dueDate,
          completedAt,
          createdAt: existingTask.createdAt,
          startedAt: existingTask.startedAt,
          revisionCount: approved.revisionCount,
          proofPhotoUrl: existingTask.proofPhotoUrl,
          ...evidence,
          communication: input.kpiCommunicationScore,
          creativity: input.kpiCreativityScore,
        });
        const avgScore = weightedKpiAverage(metrics);
        const kpiScoreStr = `${avgScore}/5`;

        await db.update(tasks).set({
          status: "Selesai",
          completedAt,
          kpiTimelinessScore: metrics.timeliness,
          kpiResponsivenessScore: metrics.responsiveness,
          kpiDocumentationScore: metrics.documentation,
          revisionCount: approved.revisionCount,
          kpiQualityScore: metrics.quality,
          kpiAccuracyScore: metrics.timeliness,
          kpiCommunicationScore: metrics.communication,
          kpiCreativityScore: metrics.creativity,
          kpiScore: kpiScoreStr,
          adminReviewNotes: input.adminReviewNotes || null,
        }).where(eq(tasks.id, input.id));

        return { success: true };
      }),

    setTaskDelayed: protectedProcedure
      .input(z.object({ id: z.number().int(), delayed: z.boolean(), notes: z.string().optional(), estimatedDueDate: z.string().optional() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [task] = await db.select().from(tasks).where(eq(tasks.id, input.id)).limit(1);
        if (!task) throw new Error("Tugas tidak ditemukan");
        await assertAdminCanReviewTask(db, ctx.user, task);

        if (input.delayed) {
          await db.update(tasks).set({
            status: "Tertunda",
            isDelayedForOther: 1,
            adminReviewNotes: input.notes || "Ditunda karena pihak/orang lain",
            adminEstimatedDueDate: input.estimatedDueDate || null,
          }).where(eq(tasks.id, input.id));
        } else {
          await db.update(tasks).set({
            status: "Sedang Dikerjakan",
            isDelayedForOther: 0,
            adminReviewNotes: input.notes || null,
            adminEstimatedDueDate: null,
          }).where(eq(tasks.id, input.id));
        }

        return { success: true };
      }),

    submitTaskProof: protectedProcedure
      .input(z.object({ id: z.number().int().positive(), proofPhotoUrl: z.string() }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [task] = await db.select().from(tasks).where(eq(tasks.id, input.id)).limit(1);
        if (!task) throw new Error("Tugas tidak ditemukan");
        if (ctx.user.role !== "admin") {
          const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);
          if (!isTaskAssignedToStaff(task, ctx.user, profile)) {
            throw new Error("Anda tidak memiliki akses ke tugas ini");
          }
          assertStaffChecklistEventOpen(task);
        } else {
          await assertAdminCanReviewTask(db, ctx.user, task);
        }

        const submittedPhotoUrl = preserveTaskProofLink(input.proofPhotoUrl);
        let photoUrl = submittedPhotoUrl ?? "";
        // If client passed raw base64 data, store it in S3 object storage to avoid database column size limits
        if (isInlineTaskProofImage(photoUrl)) {
          try {
            const matches = photoUrl.match(/^data:(image\/[a-zA-Z+-]+);base64,(.+)$/);
            if (matches && matches[1] && matches[2]) {
              const mimeType = matches[1];
              const base64Data = matches[2];
              const buffer = Buffer.from(base64Data, "base64");
              const ext = mimeType.split("/")[1] || "png";
              const key = `task-proofs/task_${input.id}_${Date.now()}.${ext}`;
              const stored = await storagePut(key, buffer, mimeType);
              if (stored && stored.url) {
                // Persist the stable Manus storage path, not an expiring signed URL.
                photoUrl = stored.url;
              }
            }
          } catch (err) {
            console.error("[Storage] Failed to upload proof photo to S3, falling back to direct string:", err);
          }
        }

        // External links remain exactly as entered by staff so Admin can copy and
        // open the same URL. Uploaded data URLs are replaced with their stable
        // internal storage path above.
        if (ctx.user.role !== "admin") assertStaffChecklistEventOpen(task);
        await db.update(tasks).set({ proofPhotoUrl: preserveTaskProofLink(photoUrl) }).where(eq(tasks.id, input.id));
        return { success: true, message: "Bukti foto tugas berhasil disimpan" };
      }),

    updateTaskDetails: protectedProcedure
      .input(z.object({
        id: z.number().int(),
        title: z.string().min(1),
        description: z.string().optional(),
        dueDate: z.string().min(1).optional(),
        priority: z.enum(["Rendah", "Sedang", "Tinggi", "Darurat"]).optional(),
        adminReviewNotes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [task] = await db.select().from(tasks).where(eq(tasks.id, input.id)).limit(1);
        if (!task) throw new Error("Tugas tidak ditemukan");
        if (ctx.user.role !== "admin") {
          const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);
          if (!isTaskAssignedToStaff(task, ctx.user, profile)) {
            throw new Error("Akses ditolak");
          }
          await db.update(tasks).set(buildStaffTaskUpdate(input)).where(eq(tasks.id, input.id));
          return { success: true };
        }
        await db.update(tasks).set(buildAdminTaskUpdate({
          title: input.title,
          description: input.description,
          dueDate: input.dueDate || task.dueDate,
          priority: input.priority || task.priority,
          adminReviewNotes: input.adminReviewNotes,
        }, task.adminReviewNotes)).where(eq(tasks.id, input.id));
        return { success: true };
      }),

    // Activities per task
    listActivities: protectedProcedure
      .input(z.object({ taskId: z.number().int().positive() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) return [];
        const [task] = await db.select().from(tasks).where(eq(tasks.id, input.taskId)).limit(1);
        if (!task) throw new Error("Tugas tidak ditemukan");
        await assertTaskConversationAccess(db, ctx.user, task);
        return await db.select().from(taskActivities).where(eq(taskActivities.taskId, input.taskId)).orderBy(desc(taskActivities.activityDate));
      }),

    addActivity: protectedProcedure
      .input(z.object({
        taskId: z.number().int(),
        activityDate: z.string().min(1),
        activityTitle: z.string().min(1),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const [task] = await db.select().from(tasks).where(eq(tasks.id, input.taskId)).limit(1);
        if (!task) throw new Error("Tugas tidak ditemukan");
        await assertTaskConversationAccess(db, ctx.user, task);

        await db.insert(taskActivities).values({
          taskId: input.taskId,
          activityDate: input.activityDate,
          activityTitle: input.activityTitle,
          notes: input.notes || null,
        });
        return { success: true };
      }),

    // Chat messages (direct chat & general forum)
    listChatMessages: protectedProcedure
      .input(z.object({ taskId: z.number().int().positive().optional(), receiverId: z.string().optional(), isGeneral: z.number().int().default(0) }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) return [];

        if (input.taskId) {
          const [task] = await db.select().from(tasks).where(eq(tasks.id, input.taskId)).limit(1);
          if (!task) throw new Error("Tugas tidak ditemukan");
          await assertTaskConversationAccess(db, ctx.user, task);
          const messages = await db
            .select()
            .from(chatMessages)
            .where(eq(chatMessages.taskId, input.taskId))
            .orderBy(desc(chatMessages.createdAt))
            .limit(200);
          return messages.reverse();
        }

        // Do not load the entire forum/direct-message history into every Admin
        // dashboard request. Fetch only the latest page, then restore ascending
        // order for the chat UI.
        if (input.isGeneral === 1) {
          const messages = await db
            .select()
            .from(chatMessages)
            .where(eq(chatMessages.isGeneral, 1))
            .orderBy(desc(chatMessages.createdAt))
            .limit(200);
          return messages.reverse();
        }

        const curId = String(ctx.user.id);
        const recId = input.receiverId || "";
        if (!recId) return [];
        const messages = await db
          .select()
          .from(chatMessages)
          .where(and(
            eq(chatMessages.isGeneral, 0),
            or(
              and(eq(chatMessages.senderId, curId), eq(chatMessages.receiverId, recId)),
              and(eq(chatMessages.senderId, recId), eq(chatMessages.receiverId, curId)),
            ),
          ))
          .orderBy(desc(chatMessages.createdAt))
          .limit(200);
        return messages.reverse();
      }),

    sendChatMessage: protectedProcedure
      .input(z.object({ taskId: z.number().int().positive().optional(), receiverId: z.string().optional(), message: z.string().trim().min(1).max(5000), isGeneral: z.number().int().default(0) }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        if (input.taskId) {
          const [task] = await db.select().from(tasks).where(eq(tasks.id, input.taskId)).limit(1);
          if (!task) throw new Error("Tugas tidak ditemukan");
          await assertTaskConversationAccess(db, ctx.user, task);
        }

        await db.insert(chatMessages).values({
          taskId: input.taskId ?? null,
          senderId: String(ctx.user.id),
          senderName: ctx.user.name || "User",
          receiverId: input.taskId ? null : (input.receiverId || null),
          message: input.message.trim(),
          isGeneral: input.taskId ? 0 : input.isGeneral,
        });
        return { success: true };
      }),
  }),
  roomBooking: router({
    staffListBookings: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];
      const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);
      if (ctx.user.role !== 'admin' && (!profile || !profile.canManageRoomBooking)) {
        throw new Error("Akses kelola pemesanan ruangan belum diberikan");
      }
      const bookings = await db.select().from(roomBookings).orderBy(desc(roomBookings.createdAt));
      const result = [];
      for (const b of bookings) {
        const rooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, b.id));
        result.push({ ...b, rooms });
      }
      return result;
    }),

    staffUpdateBookingStatus: protectedProcedure
      .input(z.object({
        bookingId: z.number(),
        status: z.enum(["Disetujui", "Ditolak", "Batal"]),
        adminNotes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);
        if (ctx.user.role !== 'admin' && (!profile || !profile.canManageRoomBooking)) {
          throw new Error("Akses kelola pemesanan ruangan belum diberikan");
        }

        const [targetBooking] = await db.select().from(roomBookings).where(eq(roomBookings.id, input.bookingId));
        if (!targetBooking) throw new Error("Booking tidak ditemukan");

        await db.update(roomBookings)
          .set({
            status: input.status,
            adminNotes: input.adminNotes !== undefined ? input.adminNotes : targetBooking.adminNotes,
          })
          .where(eq(roomBookings.id, targetBooking.id));

        const rooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, targetBooking.id));
        if (targetBooking.telegramId?.trim()) {
          const roomNames = rooms.map((r) => `${r.roomName} (${r.branch})`).join(", ");
          const statusText = input.status === "Disetujui" ? "DISETUJUI" : input.status === "Ditolak" ? "DITOLAK" : "DIBATALKAN";
          const message = [
            `Pemberitahuan Status Pemesanan Ruangan: ${statusText}`,
            "",
            `Kode Booking: ${targetBooking.bookingCode}`,
            `Ruangan: ${roomNames}`,
            `Tanggal: ${targetBooking.eventDate}`,
            `Pukul: ${targetBooking.startTime} - ${targetBooking.endTime}`,
            input.adminNotes ? `Catatan Pengelola: ${input.adminNotes}` : "",
            "",
            "Terima kasih telah menggunakan layanan pemesanan ruangan Puri Intergen Church.",
          ].filter(Boolean).join("\n");
          sendTelegramNotification(targetBooking.telegramId, message).catch((err) => {
            console.error("[Telegram] Error sending staff room booking status notification:", err);
          });
        }

        return { success: true };
      }),

    staffUpdateBookingDetails: protectedProcedure
      .input(z.object({
        bookingId: z.number(),
        eventDate: z.string().min(5),
        startTime: z.string().min(3),
        endTime: z.string().min(3),
        roomIds: z.array(z.number()).min(1),
        status: z.enum(["Pending", "Disetujui", "Ditolak", "Batal"]),
        adminNotes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);
        if (ctx.user.role !== 'admin' && (!profile || !profile.canManageRoomBooking)) {
          throw new Error("Akses kelola pemesanan ruangan belum diberikan");
        }

        const [targetBooking] = await db.select().from(roomBookings).where(eq(roomBookings.id, input.bookingId));
        if (!targetBooking) throw new Error("Booking tidak ditemukan");

        // Cek bentrok ruangan jika status bukan Batal/Ditolak
        if (input.status === "Disetujui" || input.status === "Pending") {
          const allBookings = await db.select().from(roomBookings).where(and(
            ne(roomBookings.id, targetBooking.id),
            eq(roomBookings.eventDate, input.eventDate),
            inArray(roomBookings.status, ["Pending", "Disetujui"])
          ));

          const requestedRooms = await db.select().from(roomCatalogs).where(inArray(roomCatalogs.id, input.roomIds));

          for (const b of allBookings) {
            const timeOverlap = (input.startTime < b.endTime && input.endTime > b.startTime);
            if (timeOverlap) {
              const bRooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, b.id));
              const conflict = bRooms.some((br) => input.roomIds.includes(br.roomId));
              if (conflict) {
                const confRoom = requestedRooms.find(r => bRooms.some(br => br.roomId === r.id));
                throw new Error(`Ruangan ${confRoom?.roomName || 'tersebut'} (${confRoom?.branch || ''}) sudah dibooking pada tanggal dan jam tersebut (${b.startTime} - ${b.endTime}).`);
              }
            }
          }
        }

        // Update roomBookings
        await db.update(roomBookings)
          .set({
            eventDate: input.eventDate,
            startTime: input.startTime,
            endTime: input.endTime,
            status: input.status,
            adminNotes: input.adminNotes !== undefined ? input.adminNotes : targetBooking.adminNotes,
          })
          .where(eq(roomBookings.id, targetBooking.id));

        // Update bookingRooms
        await db.delete(bookingRooms).where(eq(bookingRooms.bookingId, targetBooking.id));
        const newRoomsList = await db.select().from(roomCatalogs).where(inArray(roomCatalogs.id, input.roomIds));
        for (const r of newRoomsList) {
          await db.insert(bookingRooms).values({
            bookingId: targetBooking.id,
            roomId: r.id,
            roomName: r.roomName,
            branch: r.branch,
          });
        }

        // Kirim Telegram notifikasi jika ada
        if (targetBooking.telegramId?.trim()) {
          const roomNames = newRoomsList.map((r) => `${r.roomName} (${r.branch})`).join(", ");
          const statusText = input.status === "Disetujui" ? "DISETUJUI (DIPERBARUI)" : input.status === "Ditolak" ? "DITOLAK" : input.status === "Batal" ? "DIBATALKAN" : "PENDING";
          const message = [
            `Pembaruan Jadwal/Status Pemesanan Ruangan: ${statusText}`,
            "",
            `Kode Booking: ${targetBooking.bookingCode}`,
            `Ruangan: ${roomNames}`,
            `Tanggal: ${input.eventDate}`,
            `Pukul: ${input.startTime} - ${input.endTime}`,
            input.adminNotes ? `Catatan Pengelola: ${input.adminNotes}` : "",
            "",
            "Terima kasih telah menggunakan layanan pemesanan ruangan Puri Intergen Church.",
          ].filter(Boolean).join("\n");
          sendTelegramNotification(targetBooking.telegramId, message).catch((err) => {
            console.error("[Telegram] Error sending updated room booking notification:", err);
          });
        }

        return { success: true };
      }),

    listCatalogs: publicProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      const rooms = await db.select().from(roomCatalogs).orderBy(roomCatalogs.branch, roomCatalogs.roomName);
      return rooms;
    }),

    createCatalog: protectedProcedure
      .input(z.object({
        roomName: z.string().min(1),
        branch: z.enum(["Puri", "HOB", "LOT"]),
        capacity: z.number().int().min(1),
        description: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Unauthorized");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        await db.insert(roomCatalogs).values({
          roomName: input.roomName,
          branch: input.branch,
          capacity: input.capacity,
          description: input.description,
        });
        return { success: true };
      }),

    updateCatalog: protectedProcedure
      .input(z.object({
        id: z.number(),
        roomName: z.string().min(1),
        branch: z.enum(["Puri", "HOB", "LOT"]),
        capacity: z.number().int().min(1),
        description: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Unauthorized");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        await db.update(roomCatalogs)
          .set({
            roomName: input.roomName,
            branch: input.branch,
            capacity: input.capacity,
            description: input.description || "",
          })
          .where(eq(roomCatalogs.id, input.id));
        return { success: true };
      }),

    deleteCatalog: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Unauthorized");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        // booking_rooms menyimpan snapshot nama/cabang untuk menjaga riwayat booking.
        // Karena tidak ada foreign key yang memaksa katalog tetap ada, relasi historis dibiarkan.
        await db.delete(roomCatalogs).where(eq(roomCatalogs.id, input.id));
        return { success: true };
      }),

    seedDefaultRooms: publicProcedure.mutation(async () => {
      const db = await getDb();
      if (!db) return { seeded: false };
      const existing = await db.select().from(roomCatalogs);
      if (existing.length > 0) return { seeded: false };

      const defaultRooms = [
        { roomName: "Main Hall HOB", branch: "HOB" as const, capacity: 1100, description: "Ibadah / acara utama" },
        { roomName: "Main Hall Puri", branch: "Puri" as const, capacity: 500, description: "Ibadah / acara utama" },
        { roomName: "Revival Hall", branch: "HOB" as const, capacity: 400, description: "Ibadah / kebaktian besar" },
        { roomName: "Lounge HOB", branch: "HOB" as const, capacity: 30, description: "Ruang santai / diskusi" },
        { roomName: "Aula SM Puri", branch: "Puri" as const, capacity: 30, description: "Sekolah Minggu Puri" },
        { roomName: "Aula SM HOB", branch: "HOB" as const, capacity: 80, description: "Sekolah Minggu HOB" },
        { roomName: "Rg Meeting Sekre", branch: "Puri" as const, capacity: 15, description: "Rapat sekretariat" },
        { roomName: "Rg Pengerja HOB", branch: "HOB" as const, capacity: 15, description: "Ruang pengerja" },
        { roomName: "Balita HOB", branch: "HOB" as const, capacity: 25, description: "Kelas balita" },
        { roomName: "Batita HOB", branch: "HOB" as const, capacity: 15, description: "Kelas batita" },
        { roomName: "Pratama 1 - HOB", branch: "HOB" as const, capacity: 10, description: "Kelas Pratama 1" },
        { roomName: "Pratama 2 - HOB", branch: "HOB" as const, capacity: 10, description: "Kelas Pratama 2" },
        { roomName: "Pratama 3 - HOB", branch: "HOB" as const, capacity: 10, description: "Kelas Pratama 3" },
        { roomName: "Madya 4 - HOB", branch: "HOB" as const, capacity: 10, description: "Kelas Madya 4" },
        { roomName: "Madya 5 - HOB", branch: "HOB" as const, capacity: 10, description: "Kelas Madya 5" },
        { roomName: "Tunas 6 - HOB", branch: "HOB" as const, capacity: 10, description: "Kelas Tunas 6" },
        { roomName: "Lobby HOB", branch: "HOB" as const, capacity: 30, description: "Area lobby" },
        { roomName: "Balita Puri", branch: "Puri" as const, capacity: 15, description: "Kelas balita Puri" },
        { roomName: "Pratama Puri", branch: "Puri" as const, capacity: 15, description: "Kelas Pratama Puri" },
        { roomName: "Madya Puri", branch: "Puri" as const, capacity: 15, description: "Kelas Madya Puri" },
        { roomName: "Rg Pengerja Puri", branch: "Puri" as const, capacity: 15, description: "Ruang pengerja Puri" },
        { roomName: "Kolam Baptisan", branch: "Puri" as const, capacity: 10, description: "Ruang kolam baptisan" },
      ];

      for (const r of defaultRooms) {
        await db.insert(roomCatalogs).values(r);
      }
      return { seeded: true };
    }),

    createBooking: publicProcedure
      .input(z.object({
        applicantName: z.string().min(1),
        applicantEmail: z.string().email().optional().or(z.literal("")),
        applicantPhone: z.string().min(5),
        telegramId: z.string().optional(),
        organization: z.string().optional(),
        eventTitle: z.string().trim().min(1).max(255),
        eventDetails: z.string().trim().max(10000).optional().or(z.literal("")),
        eventPurpose: z.string().min(3),
        eventDate: z.string().min(5),
        startTime: z.string().min(3),
        endTime: z.string().min(3),
        roomIds: z.array(z.number()).min(1),
      }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const roomIds = uniqueRoomIds(input.roomIds);
        validateRoomBookingWindow({ ...input, roomIds });
        const randCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        const bookingCode = `ROOM-${new Date().getFullYear()}-${randCode}`;

        await db.transaction(async (tx: any) => {
          const selectedRooms = await tx.select().from(roomCatalogs).where(inArray(roomCatalogs.id, roomIds)).for("update");
          if (selectedRooms.length !== roomIds.length) {
            throw new Error("Salah satu ruangan yang dipilih tidak ditemukan atau sudah dihapus dari katalog.");
          }
          await assertRoomBookingAvailability(tx, { ...input, roomIds });

          const [insRes] = await tx.insert(roomBookings).values({
            bookingCode,
            applicantName: input.applicantName,
            applicantEmail: input.applicantEmail || null,
            applicantPhone: input.applicantPhone,
            telegramId: input.telegramId || null,
            organization: input.organization || "",
            eventTitle: input.eventTitle,
            eventDetails: input.eventDetails || null,
            eventPurpose: input.eventPurpose,
            eventDate: input.eventDate,
            startTime: input.startTime,
            endTime: input.endTime,
            status: "Pending",
          });
          const bookingId = Number(insRes.insertId || (insRes as any)[0] || 1);
          for (const room of selectedRooms) {
            await tx.insert(bookingRooms).values({
              bookingId,
              roomId: room.id,
              roomName: room.roomName,
              branch: room.branch,
            });
          }
        });

        return { success: true, bookingCode };
      }),

    checkBooking: publicProcedure
      .input(z.object({ bookingCode: z.string().min(1) }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return null;
        const [booking] = await db.select().from(roomBookings).where(eq(roomBookings.bookingCode, input.bookingCode.trim().toUpperCase()));
        if (!booking) return null;

        const rooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, booking.id));
        return { ...booking, rooms };
      }),

    getByCode: publicProcedure
      .input(z.object({
        bookingCode: z.string().min(1),
      }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [booking] = await db.select().from(roomBookings).where(eq(roomBookings.bookingCode, input.bookingCode));
        if (!booking) throw new Error("Booking tidak ditemukan");
        const rooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, booking.id));
        return { ...booking, rooms };
      }),

    listBookings: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') throw new Error("Unauthorized");
      const db = await getDb();
      if (!db) return [];
      const bookings = await db.select().from(roomBookings).orderBy(desc(roomBookings.createdAt));
      
      const result = [];
      for (const b of bookings) {
        const rooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, b.id));
        result.push({ ...b, rooms });
      }
      return result;
    }),



    listApprovedBookingsForCalendar: protectedProcedure
      .input(z.object({
        startDate: z.string().min(5),
        endDate: z.string().min(5),
      }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return [];
        const bookings = await db.select({
          id: roomBookings.id,
          eventTitle: roomBookings.eventTitle,
          eventDetails: roomBookings.eventDetails,
          eventPurpose: roomBookings.eventPurpose,
          eventDate: roomBookings.eventDate,
          startTime: roomBookings.startTime,
          endTime: roomBookings.endTime,
        }).from(roomBookings).where(
          and(
            eq(roomBookings.status, "Disetujui"),
            gte(roomBookings.eventDate, input.startDate),
            lte(roomBookings.eventDate, input.endDate),
          ),
        ).orderBy(asc(roomBookings.eventDate), asc(roomBookings.startTime));

        const result = [];
        for (const booking of bookings) {
          const rooms = await db.select({
            roomId: bookingRooms.roomId,
            roomName: bookingRooms.roomName,
            branch: bookingRooms.branch,
          }).from(bookingRooms).where(eq(bookingRooms.bookingId, booking.id));
          result.push({ ...booking, rooms });
        }
        return result;
      }),


    updateBookingSchedule: protectedProcedure
      .input(z.object({
        bookingId: z.number().int().positive(),
        roomIds: z.array(z.number().int().positive()).min(1),
        eventDate: z.string().min(5),
        startTime: z.string().min(3),
        endTime: z.string().min(3),
        adminNotes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const roomIds = uniqueRoomIds(input.roomIds);
        validateRoomBookingWindow({ ...input, roomIds });
        let targetBooking: any;
        let selectedRooms: Array<typeof roomCatalogs.$inferSelect> = [];

        await db.transaction(async (tx: any) => {
          [targetBooking] = await tx.select().from(roomBookings).where(eq(roomBookings.id, input.bookingId));
          if (!targetBooking) throw new Error("Booking tidak ditemukan");
          selectedRooms = await tx.select().from(roomCatalogs).where(inArray(roomCatalogs.id, roomIds)).for("update");
          if (selectedRooms.length !== roomIds.length) throw new Error("Salah satu ruangan yang dipilih tidak ditemukan atau sudah dihapus dari katalog.");
          await assertRoomBookingAvailability(tx, {
            bookingId: targetBooking.id,
            eventDate: input.eventDate,
            startTime: input.startTime,
            endTime: input.endTime,
            roomIds,
          });

          await tx.update(roomBookings)
            .set({ eventDate: input.eventDate, startTime: input.startTime, endTime: input.endTime, adminNotes: input.adminNotes?.trim() || targetBooking.adminNotes || "" })
            .where(eq(roomBookings.id, targetBooking.id));
          await tx.delete(bookingRooms).where(eq(bookingRooms.bookingId, targetBooking.id));
          for (const room of selectedRooms) {
            await tx.insert(bookingRooms).values({ bookingId: targetBooking.id, roomId: room.id, roomName: room.roomName, branch: room.branch });
          }
        });

        const [updatedBooking] = await db.select().from(roomBookings).where(eq(roomBookings.id, targetBooking.id));
        if (updatedBooking?.telegramId?.trim()) {
          const roomNames = selectedRooms.map((room) => `${room.roomName} (${room.branch})`).join(", ");
          const message = [
            "Pemberitahuan perubahan pemesanan ruangan",
            "",
            `Kode Booking: ${updatedBooking.bookingCode}`,
            `Status: ${updatedBooking.status}`,
            `Ruangan: ${roomNames}`,
            `Tanggal: ${updatedBooking.eventDate}`,
            `Pukul: ${updatedBooking.startTime} - ${updatedBooking.endTime}`,
            updatedBooking.adminNotes ? `Catatan Admin: ${updatedBooking.adminNotes}` : "",
            "",
            "Silakan cek kembali detail booking Anda melalui halaman status.",
          ].filter(Boolean).join("\n");
          sendTelegramNotification(updatedBooking.telegramId, message).catch((error) => {
            console.error("[Telegram] Error sending booking change notification:", error);
          });
        }

        return { success: true };
      }),

    deleteBooking: protectedProcedure
      .input(z.object({ bookingId: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        if (!canDeleteRoomBooking(ctx.user)) {
          throw new Error(roomBookingDeleteDeniedMessage());
        }
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [targetBooking] = await db.select().from(roomBookings).where(eq(roomBookings.id, input.bookingId)).limit(1);
        if (!targetBooking) throw new Error("Booking tidak ditemukan");

        await db.transaction(async (tx: any) => {
          await tx.delete(bookingRooms).where(eq(bookingRooms.bookingId, targetBooking.id));
          await tx.delete(roomBookings).where(eq(roomBookings.id, targetBooking.id));
        });
        return { success: true, bookingId: targetBooking.id, bookingCode: targetBooking.bookingCode };
      }),
    updateBookingStatus: protectedProcedure
      .input(z.object({
        bookingId: z.number(),
        status: z.enum(["Disetujui", "Ditolak", "Batal"]),
        adminNotes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        if (ctx.user.role !== 'admin') {
          const [profile] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, ctx.user.id)).limit(1);
          if (!profile || profile.canManageRoomBooking !== true) {
            throw new Error("Anda tidak memiliki hak akses untuk mengelola atau menyetujui pemesanan ruangan.");
          }
        }

        let targetBooking: any;
        await db.transaction(async (tx: any) => {
          [targetBooking] = await tx.select().from(roomBookings).where(eq(roomBookings.id, input.bookingId));
          if (!targetBooking) throw new Error("Booking tidak ditemukan");

          if (input.status === "Disetujui") {
            const targetRooms = await tx.select().from(bookingRooms).where(eq(bookingRooms.bookingId, targetBooking.id));
            const roomIds = uniqueRoomIds(targetRooms.map((room: any) => room.roomId));
            const lockedRooms = await tx.select().from(roomCatalogs).where(inArray(roomCatalogs.id, roomIds)).for("update");
            if (lockedRooms.length !== roomIds.length) throw new Error("Salah satu ruangan booking sudah tidak tersedia di katalog.");
            await assertRoomBookingAvailability(tx, {
              bookingId: targetBooking.id,
              eventDate: targetBooking.eventDate,
              startTime: targetBooking.startTime,
              endTime: targetBooking.endTime,
              roomIds,
            });
          }

          await tx.update(roomBookings)
            .set({ status: input.status, adminNotes: input.adminNotes || "" })
            .where(eq(roomBookings.id, input.bookingId));
        });

        // Kirim notifikasi Telegram jika pemohon mengisi telegramId
        const [updatedBooking] = await db.select().from(roomBookings).where(eq(roomBookings.id, input.bookingId));
        if (updatedBooking && updatedBooking.telegramId && updatedBooking.telegramId.trim() !== "") {
          const bookedRooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, updatedBooking.id));
          const roomNamesStr = bookedRooms.map((r) => r.roomName).join(", ");
          const statusText = input.status === "Disetujui" ? "DISETUJUI" : input.status === "Batal" ? "BATAL" : "DITOLAK";
          const msg = [
            "Pemberitahuan status peminjaman ruangan",
            "",
            `Kode Booking: ${updatedBooking.bookingCode}`,
            `Status: ${statusText}`,
            `Pemohon: ${updatedBooking.applicantName}`,
            `Ruangan: ${roomNamesStr}`,
            `Tanggal: ${updatedBooking.eventDate}`,
            `Pukul: ${updatedBooking.startTime} - ${updatedBooking.endTime}`,
            input.adminNotes ? `Catatan Admin: ${input.adminNotes}` : "",
            "",
            "Terima kasih telah menggunakan sistem Puri Intergen Church.",
          ].filter(Boolean).join("\n");

          sendTelegramNotification(updatedBooking.telegramId, msg).catch((err) => {
            console.error("[Telegram] Error triggering notification:", err);
          });
        }

        return { success: true };
      }),
  }),

  // Telegram Access Codes Management
  telegramCodes: router({
    list: publicProcedure.query(async () => {
      const database = await getDb();
      if (!database) return [];
      const codes = await database.select().from(telegramAccessCodes).orderBy(desc(telegramAccessCodes.createdAt));
      return codes;
    }),
    create: adminProcedure
      .input(z.object({
        code: z.string().min(2),
        description: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const database = await getDb();
        if (!database) throw new Error('Database not available');
        await database.insert(telegramAccessCodes).values({
          code: input.code.toUpperCase().trim(),
          description: input.description || "",
          isActive: true,
          createdBy: ctx.user.name || ctx.user.email,
        });
        return { success: true };
      }),
    toggle: adminProcedure
      .input(z.object({
        id: z.number(),
        isActive: z.boolean(),
      }))
      .mutation(async ({ ctx, input }) => {
        const database = await getDb();
        if (!database) throw new Error('Database not available');
        await database.update(telegramAccessCodes)
          .set({ isActive: input.isActive })
          .where(eq(telegramAccessCodes.id, input.id));
        return { success: true };
      }),
    delete: adminProcedure
      .input(z.object({
        id: z.number(),
      }))
      .mutation(async ({ ctx, input }) => {
        const database = await getDb();
        if (!database) throw new Error('Database not available');
        await database.delete(telegramAccessCodes).where(eq(telegramAccessCodes.id, input.id));
        return { success: true };
      }),
  }),
  announcements: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];
      return await db.select().from(announcements).orderBy(desc(announcements.createdAt));
    }),
    create: protectedProcedure
      .input(z.object({
        title: z.string().min(1),
        content: z.string().min(1),
        category: z.string().default("Umum"),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.insert(announcements).values({
          title: input.title,
          content: input.content,
          category: input.category,
          createdBy: ctx.user.name || ctx.user.email || "Admin",
        });
        return { success: true };
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.delete(announcements).where(eq(announcements.id, input.id));
        return { success: true };
      }),
  }),
});



export type AppRouter = typeof appRouter;
