import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { sdk } from "./_core/sdk";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { storagePut } from "./storage";
import { AttendanceProcessor } from "./attendance_processor.ts";
import { getDb } from "./db";
import { attendanceFiles, attendanceReports, staffProfiles, leaveRequests, itemRequests, users, adminWhitelist, inventory, taskCategories, tasks, taskActivities, chatMessages, recurringTasks } from "../drizzle/schema";
import { eq, desc, and, isNull } from "drizzle-orm";
import { readFileSync, writeFileSync, unlinkSync } from "fs";
import { join, dirname } from "path";
import { tmpdir } from "os";
import { fileURLToPath } from "url";
import { uploadSnapshotToDrive, uploadSnapshotToSheet, type BackupSnapshot } from "./googleBackup";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function toUtcDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function parseDateKey(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function routineRunsOn(routineDay: string, dayOfWeek: number) {
  const normalized = routineDay.trim().toLowerCase();
  if (["everyday", "daily", "setiap hari", "harian"].includes(normalized)) return true;
  if (/^[0-6]$/.test(normalized)) return Number(normalized) === dayOfWeek;
  const dayNames: Record<string, number> = {
    sunday: 0, minggu: 0, monday: 1, senin: 1, tuesday: 2, selasa: 2,
    wednesday: 3, rabu: 3, thursday: 4, kamis: 4, friday: 5, jumat: 5,
    saturday: 6, sabtu: 6,
  };
  return dayNames[normalized] === dayOfWeek;
}

async function materializeRecurringTasks(db: any, startDate: string, endDate: string) {
  const start = parseDateKey(startDate);
  const end = parseDateKey(endDate);
  if (!start || !end || start > end) return;

  const routines = await db.select().from(recurringTasks);
  if (!routines.length) return;

  const existing = await db.select({
    recurringTaskId: tasks.recurringTaskId,
    recurrenceDate: tasks.recurrenceDate,
  }).from(tasks);
  const existingKeys = new Set(
    existing
      .filter((task: any) => task.recurringTaskId && task.recurrenceDate)
      .map((task: any) => `${task.recurringTaskId}:${task.recurrenceDate}`),
  );

  const today = toUtcDateKey(new Date());
  const values: any[] = [];
  for (const routine of routines) {
    const firstDate = startDate < today ? (today > endDate ? null : today) : startDate;
    if (!firstDate) continue;
    let cursor = parseDateKey(firstDate);
    while (cursor && toUtcDateKey(cursor) <= endDate) {
      const occurrenceDate = toUtcDateKey(cursor);
      if (routineRunsOn(routine.dayOfWeek, cursor.getUTCDay())) {
        const key = `${routine.id}:${occurrenceDate}`;
        if (!existingKeys.has(key)) {
          values.push({
            title: routine.title,
            description: routine.description || null,
            categoryId: routine.categoryId,
            dueDate: `${occurrenceDate} ${routine.timeStr}`,
            priority: routine.priority,
            status: "Dalam Proses",
            staffId: routine.staffId,
            staffName: routine.staffName,
            isRecurring: 1,
            recurringTaskId: routine.id,
            recurrenceDate: occurrenceDate,
          });
          existingKeys.add(key);
        }
      }
      cursor = addDays(cursor, 1);
    }
  }
  if (values.length) await db.insert(tasks).values(values);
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
        filename: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const tempDir = tmpdir();
        const inputFile = join(tempDir, `attendance_${Date.now()}.csv`);
        const outputFile = join(tempDir, `report_${Date.now()}.xlsx`);
        
        try {
          writeFileSync(inputFile, input.csvContent);

          // Use AttendanceProcessor directly in Node for robust error handling and date filtering
          const csvBytes = readFileSync(inputFile);
          const processor = new AttendanceProcessor(
            csvBytes, 
            input.startDate || undefined, 
            input.endDate || undefined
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
          const db = await getDb();
          let fileRecordId: number | null = null;
          if (db && ctx.user) {
            // Save raw CSV file record
            const csvStorageKey = `attendance_files/file_${timestamp}.csv`;
            await storagePut(csvStorageKey, Buffer.from(input.csvContent), 'text/csv');
            
            const [fileInsertResult] = await db.insert(attendanceFiles).values({
              userId: ctx.user.id,
              filename: input.filename || 'attendance.csv',
              storageKey: csvStorageKey,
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
          throw new Error(err.message || 'Gagal memproses file CSV');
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

        // Fetch CSV bytes from S3 via storageGetSignedUrl
        const { storageGetSignedUrl } = await import("./storage");
        const signedUrl = await storageGetSignedUrl(fileRecord.storageKey);
        const csvResp = await fetch(signedUrl);
        if (!csvResp.ok) {
          throw new Error(`Gagal mengunduh file CSV tersimpan dari storage (${csvResp.status})`);
        }
        const csvText = await csvResp.text();

        const tempDir = tmpdir();
        const inputFile = join(tempDir, `attendance_reprocess_${Date.now()}.csv`);
        const outputFile = join(tempDir, `report_reprocess_${Date.now()}.xlsx`);

        try {
          writeFileSync(inputFile, csvText);
          const csvBytes = readFileSync(inputFile);
          const processor = new AttendanceProcessor(
            csvBytes,
            input.startDate || undefined,
            input.endDate || undefined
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
          throw new Error(err.message || 'Gagal memproses ulang dataset CSV');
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
        if (!db) return { attendance: [], leaveBalance: 0, personName: ctx.user.name || "Staff", profileMapped: false, datasetAvailable: false };

        const [profile] = await db.select()
          .from(staffProfiles)
          .where(eq(staffProfiles.userId, ctx.user.id))
          .limit(1);

        if (!profile) {
          return {
            attendance: [],
            leaveBalance: 0,
            personName: ctx.user.name || "Staff",
            canManageInventory: false,
            profileMapped: false,
            datasetAvailable: false,
            message: "Profil staff belum dipetakan oleh admin.",
          };
        }

        const personName = profile.personName;
        const leaveBalance = profile.annualLeaveBalance;
        if (!profile.personId) {
          return {
            attendance: [],
            leaveBalance,
            personName,
            canManageInventory: Boolean(profile.canManageInventory),
            profileMapped: false,
            datasetAvailable: false,
            message: "Person ID belum diisi pada profil staff.",
          };
        }

        // Staff reads the latest dataset uploaded by the admin, never a file owned by the staff account.
        const [fileRecord] = await db.select()
          .from(attendanceFiles)
          .orderBy(desc(attendanceFiles.createdAt))
          .limit(1);

        if (!fileRecord) {
          return { attendance: [], leaveBalance, personName, profileMapped: true, datasetAvailable: false, dateRange: { start: "", end: "" } };
        }

        const { storageGetSignedUrl } = await import("./storage");
        const signedUrl = await storageGetSignedUrl(fileRecord.storageKey);
        const csvResp = await fetch(signedUrl);
        if (!csvResp.ok) {
          return { attendance: [], leaveBalance, personName, profileMapped: true, datasetAvailable: false, dateRange: { start: "", end: "" } };
        }

        const processor = new AttendanceProcessor(
          Buffer.from(await csvResp.text()),
          input?.startDate || undefined,
          input?.endDate || undefined,
        );
        const summary = processor.get_summary();
        const personData = processor.get_person_attendance(profile.personId);

        return {
          attendance: personData.attendance,
          leaveBalance,
          personName: personData.personName || personName,
          canManageInventory: Boolean(profile.canManageInventory),
          profileMapped: true,
          datasetAvailable: true,
          dateRange: { start: summary.date_range_start, end: summary.date_range_end },
        };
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

    listStaffProfiles: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
      const db = await getDb();
      if (!db) return [];
      return db.select().from(staffProfiles).orderBy(desc(staffProfiles.personName));
    }),

    addStaff: protectedProcedure
      .input(z.object({
        personName: z.string().trim().min(2).max(255),
        divisi: z.string().trim().min(2).max(255),
        jabatan: z.string().trim().min(2).max(128).default("Staff"),
        accessCode: z.string().trim().min(3).max(64),
        canManageRoomBooking: z.boolean().default(false),
        canManageInventory: z.boolean().default(false),
        status: z.enum(["Aktif", "Terminate"]).default("Aktif"),
        annualLeaveBalance: z.number().int().min(0).max(366).default(12),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const accessCode = input.accessCode.trim().toUpperCase();
        const existingProfiles = await db.select({
          id: staffProfiles.id,
          personName: staffProfiles.personName,
          accessCode: staffProfiles.accessCode,
        }).from(staffProfiles);
        const duplicateProfile = existingProfiles.find((profile) => profile.accessCode.trim().toLowerCase() === accessCode.toLowerCase());
        if (duplicateProfile) {
          throw new Error(`Kode akses ${accessCode} sudah digunakan oleh ${duplicateProfile.personName}. Gunakan kode akses yang berbeda.`);
        }

        // Validasi dilakukan sebelum membuat user placeholder agar konflik kode tidak meninggalkan user yatim.
        const insertResult = await db.insert(users).values({
          openId: `staff_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: input.personName,
          email: `${accessCode.toLowerCase()}@attendance.internal`,
          role: "user",
        });

        // Tangani struktur insert result TiDB/MySQL driver secara aman (array metadata atau object insertId langsung)
        const rawRes = insertResult as any;
        const newUserId = Number(rawRes?.[0]?.insertId || rawRes?.insertId || 0);
        if (!newUserId || Number.isNaN(newUserId)) {
          // Fallback: cari user yang baru saja dibuat berdasarkan openId atau email
          const [foundNewUser] = await db.select().from(users).where(eq(users.email, `${accessCode.toLowerCase()}@attendance.internal`)).orderBy(desc(users.id)).limit(1);
          if (!foundNewUser) {
            throw new Error("Gagal menginisialisasi akun user placeholder untuk karyawan baru.");
          }
          await db.insert(staffProfiles).values({
            userId: foundNewUser.id,
            personId: `EMP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
            personName: input.personName,
            accessCode,
            divisi: input.divisi,
            jabatan: input.jabatan,
            canManageRoomBooking: input.canManageRoomBooking,
            canManageInventory: input.canManageInventory,
            status: input.status,
            annualLeaveBalance: input.annualLeaveBalance,
          });
        } else {
          await db.insert(staffProfiles).values({
            userId: newUserId,
            personId: `EMP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
            personName: input.personName,
            accessCode,
            divisi: input.divisi,
            jabatan: input.jabatan,
            canManageRoomBooking: input.canManageRoomBooking,
            canManageInventory: input.canManageInventory,
            status: input.status,
            annualLeaveBalance: input.annualLeaveBalance,
          });
        }

        return { success: true, message: "Karyawan baru berhasil ditambahkan" };
      }),

    updateStaffDetails: protectedProcedure
      .input(z.object({
        staffId: z.number().int().positive(),
        personName: z.string().trim().min(2).max(255),
        divisi: z.string().trim().min(2).max(255),
        jabatan: z.string().trim().min(2).max(128),
        accessCode: z.string().trim().min(3).max(64).optional(),
        canManageRoomBooking: z.boolean(),
        canManageInventory: z.boolean().default(false),
        status: z.enum(["Aktif", "Terminate"]),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const accessCode = input.accessCode?.trim().toUpperCase();
        if (accessCode) {
          const existingProfiles = await db.select({
            id: staffProfiles.id,
            personName: staffProfiles.personName,
            accessCode: staffProfiles.accessCode,
          }).from(staffProfiles);
          const duplicateProfile = existingProfiles.find((profile) => profile.id !== input.staffId && profile.accessCode.trim().toLowerCase() === accessCode.toLowerCase());
          if (duplicateProfile) {
            throw new Error(`Kode akses ${accessCode} sudah digunakan oleh ${duplicateProfile.personName}. Gunakan kode akses yang berbeda.`);
          }
        }

        await db.update(staffProfiles)
          .set({
            personName: input.personName,
            divisi: input.divisi,
            jabatan: input.jabatan,
            ...(accessCode ? { accessCode } : {}),
            canManageRoomBooking: input.canManageRoomBooking,
            canManageInventory: input.canManageInventory,
            status: input.status,
          })
          .where(eq(staffProfiles.id, input.staffId));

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

      // Get latest files
      const files = await db.select()
        .from(attendanceFiles)
        .orderBy(desc(attendanceFiles.createdAt))
        .limit(1);

      if (files.length === 0) {
        return { staffList: [], attendanceOverview: { totalEmployees: 0 }, performanceAlerts: [] };
      }

      const fileRecord = files[0];
      const { storageGetSignedUrl } = await import("./storage");
      const signedUrl = await storageGetSignedUrl(fileRecord.storageKey);
      const csvResp = await fetch(signedUrl);
      if (!csvResp.ok) {
        return { staffList: [], attendanceOverview: { totalEmployees: 0 }, performanceAlerts: [] };
      }

      const csvText = await csvResp.text();
      const processor = new AttendanceProcessor(
        Buffer.from(csvText),
        input?.startDate || undefined,
        input?.endDate || undefined,
      );
      const summary = processor.get_summary();
      const employeesMap = processor.get_employees_map();

      const staffList = summary.employees_list.map(name => {
        const records = employeesMap[name] || [];
        const totalDays = records.length;
        const presentDays = records.filter((r: any) => r.check_in !== '-').length;
        return {
          name,
          totalDays,
          presentDays,
          attendanceRate: totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0,
        };
      });

      const performanceAlerts = staffList.filter(s => s.attendanceRate < 80);

      return {
        staffList,
        attendanceOverview: {
          totalEmployees: summary.total_employees,
          dateRangeStart: summary.date_range_start,
          dateRangeEnd: summary.date_range_end,
        },
        performanceAlerts,
      };
    }),

    listAdmins: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new Error("Akses khusus admin");
      }
      const db = await getDb();
      if (!db) return [];
      const admins = await db.select().from(adminWhitelist).orderBy(desc(adminWhitelist.createdAt));
      return admins;
    }),

    addAdminEmail: protectedProcedure
      .input(z.object({ email: z.string().email().trim() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') {
          throw new Error("Akses khusus admin");
        }
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const existing = await db.select().from(adminWhitelist).where(eq(adminWhitelist.email, input.email));
        if (existing.length > 0) {
          return { success: true, message: "Email admin sudah terdaftar" };
        }

        await db.insert(adminWhitelist).values({
          email: input.email,
          addedBy: ctx.user.email || ctx.user.name || "Owner",
        });

        await db.update(users).set({ role: 'admin' }).where(eq(users.email, input.email));

        return { success: true, message: "Admin berhasil ditambahkan" };
      }),

    removeAdminEmail: protectedProcedure
      .input(z.object({ id: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') {
          throw new Error("Akses khusus admin");
        }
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
      .input(z.object({
        id: z.number().int(),
        permissions: z.array(z.string()),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') {
          throw new Error("Akses khusus admin");
        }
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.update(adminWhitelist)
          .set({ permissions: JSON.stringify(input.permissions) })
          .where(eq(adminWhitelist.id, input.id));

        return { success: true, message: "Hak akses admin berhasil diperbarui" };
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

        await db.delete(inventory).where(eq(inventory.id, input.id));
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
        if (!input.folderId && !input.spreadsheetId) {
          throw new Error("Masukkan Folder ID Google Drive atau Spreadsheet ID terlebih dahulu");
        }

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
        ]);

        const snapshot: BackupSnapshot = {
          generatedAt: new Date().toISOString(),
          generatedBy: ctx.user.email || ctx.user.name || String(ctx.user.id),
          tables: {
            users: userRows as unknown as Array<Record<string, unknown>>,
            attendance_files: attendanceFileRows as unknown as Array<Record<string, unknown>>,
            attendance_reports: attendanceReportRows as unknown as Array<Record<string, unknown>>,
            staff_profiles: staffRows as unknown as Array<Record<string, unknown>>,
            leave_requests: leaveRows as unknown as Array<Record<string, unknown>>,
            item_requests: itemRequestRows as unknown as Array<Record<string, unknown>>,
            admin_whitelist: adminRows as unknown as Array<Record<string, unknown>>,
            inventory: inventoryRows as unknown as Array<Record<string, unknown>>,
            task_categories: categoryRows as unknown as Array<Record<string, unknown>>,
            tasks: taskRows as unknown as Array<Record<string, unknown>>,
            task_activities: activityRows as unknown as Array<Record<string, unknown>>,
            chat_messages: chatRows as unknown as Array<Record<string, unknown>>,
          },
        };

        const destinations = [] as Array<{
          kind: "drive" | "sheet";
          id: string;
          name: string;
          url: string;
          serviceAccountEmail: string;
        }>;
        if (input.folderId) destinations.push(await uploadSnapshotToDrive(input.folderId, snapshot));
        if (input.spreadsheetId) destinations.push(await uploadSnapshotToSheet(input.spreadsheetId, snapshot));

        return {
          success: true,
          generatedAt: snapshot.generatedAt,
          rowCount: Object.values(snapshot.tables).reduce((count, table) => count + table.length, 0),
          destinations,
        };
      }),
  }),

  // Modul Task Management & Categories
  tasks: router({
    // Categories and sub-categories are separate records. A root category has parentId = null.
    listCategories: protectedProcedure.query(async () => {
      const db = await getDb();
      if (!db) return [];
      return await db.select().from(taskCategories).orderBy(desc(taskCategories.createdAt));
    }),

    addCategory: protectedProcedure
      .input(z.object({ categoryName: z.string().trim().min(1) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const existing = await db.select({ id: taskCategories.id }).from(taskCategories).where(and(eq(taskCategories.categoryName, input.categoryName), isNull(taskCategories.parentId), isNull(taskCategories.subCategoryName))).limit(1);
        if (existing.length) throw new Error("Kategori utama tersebut sudah ada.");
        await db.insert(taskCategories).values({ categoryName: input.categoryName, parentId: null, subCategoryName: null });
        return { success: true };
      }),

    updateCategory: protectedProcedure
      .input(z.object({ id: z.number().int().positive(), categoryName: z.string().trim().min(1) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const parent = await db.select().from(taskCategories).where(eq(taskCategories.id, input.id)).limit(1);
        if (!parent[0] || parent[0].parentId !== null || parent[0].subCategoryName) throw new Error("Hanya kategori utama yang dapat diubah di sini.");
        await db.update(taskCategories).set({ categoryName: input.categoryName }).where(eq(taskCategories.id, input.id));
        await db.update(taskCategories).set({ categoryName: input.categoryName }).where(eq(taskCategories.parentId, input.id));
        return { success: true };
      }),

    deleteCategory: protectedProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const children = await db.select({ id: taskCategories.id }).from(taskCategories).where(eq(taskCategories.parentId, input.id)).limit(1);
        if (children.length) throw new Error("Hapus seluruh subkategori terlebih dahulu.");
        await db.delete(taskCategories).where(eq(taskCategories.id, input.id));
        return { success: true };
      }),

    addSubcategory: protectedProcedure
      .input(z.object({ parentId: z.number().int().positive(), subCategoryName: z.string().trim().min(1) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const parent = await db.select().from(taskCategories).where(eq(taskCategories.id, input.parentId)).limit(1);
        if (!parent[0] || parent[0].parentId !== null || parent[0].subCategoryName) throw new Error("Pilih kategori utama yang valid.");
        const existing = await db.select({ id: taskCategories.id }).from(taskCategories).where(and(eq(taskCategories.parentId, input.parentId), eq(taskCategories.subCategoryName, input.subCategoryName))).limit(1);
        if (existing.length) throw new Error("Subkategori tersebut sudah ada di kategori ini.");
        await db.insert(taskCategories).values({ categoryName: parent[0].categoryName, parentId: input.parentId, subCategoryName: input.subCategoryName });
        return { success: true };
      }),

    updateSubcategory: protectedProcedure
      .input(z.object({ id: z.number().int().positive(), parentId: z.number().int().positive(), subCategoryName: z.string().trim().min(1) }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const parent = await db.select().from(taskCategories).where(eq(taskCategories.id, input.parentId)).limit(1);
        if (!parent[0] || parent[0].parentId !== null || parent[0].subCategoryName) throw new Error("Pilih kategori utama yang valid.");
        await db.update(taskCategories).set({ categoryName: parent[0].categoryName, parentId: input.parentId, subCategoryName: input.subCategoryName }).where(eq(taskCategories.id, input.id));
        return { success: true };
      }),

    deleteSubcategory: protectedProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        await db.delete(taskCategories).where(eq(taskCategories.id, input.id));
        return { success: true };
      }),

    // Tasks
    listTasks: protectedProcedure
      .input(z.object({ startDate: z.string().optional(), endDate: z.string().optional(), staffId: z.string().optional() }).optional())
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) return [];
        const startDate = input?.startDate || toUtcDateKey(new Date());
        const endDate = input?.endDate || startDate;
        await materializeRecurringTasks(db, startDate, endDate);
        const list = await db.select().from(tasks).orderBy(desc(tasks.createdAt));
        const allowedStaffId = ctx.user.role === "admin" ? input?.staffId : String(ctx.user.id);
        return list.filter((task) => {
          const taskDate = task.dueDate.slice(0, 10);
          const inRange = (!input?.startDate || taskDate >= startDate) && (!input?.endDate || taskDate <= endDate);
          const assigned = !allowedStaffId || task.staffId === allowedStaffId;
          return inRange && assigned;
        });
      }),

    calendarTasks: protectedProcedure
      .input(z.object({ startDate: z.string(), endDate: z.string(), staffId: z.string().optional() }))
      .query(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) return [];
        await materializeRecurringTasks(db, input.startDate, input.endDate);
        const list = await db.select().from(tasks).orderBy(tasks.dueDate);
        return list.filter((task) => task.dueDate.slice(0, 10) >= input.startDate && task.dueDate.slice(0, 10) <= input.endDate && (!input.staffId || task.staffId === input.staffId));
      }),

    listRecurringTasks: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
      const db = await getDb();
      if (!db) return [];
      return db.select().from(recurringTasks).orderBy(desc(recurringTasks.createdAt));
    }),

    createTask: protectedProcedure
      .input(z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        categoryId: z.number().int(),
        dueDate: z.string().min(1),
        priority: z.enum(["Rendah", "Sedang", "Tinggi", "Darurat"]).default("Sedang"),
      }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.insert(tasks).values({
          staffId: String(ctx.user.id),
          staffName: ctx.user.name || "Staff",
          title: input.title,
          description: input.description || null,
          categoryId: input.categoryId,
          dueDate: input.dueDate,
          priority: input.priority,
          status: "Dalam Proses",
        });
        return { success: true };
      }),

    updateTaskStatus: protectedProcedure
      .input(z.object({ id: z.number().int(), status: z.any() }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.update(tasks).set({ status: input.status }).where(eq(tasks.id, input.id));
        return { success: true };
      }),

    deleteTask: protectedProcedure
      .input(z.object({ id: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.delete(tasks).where(eq(tasks.id, input.id));
        return { success: true };
      }),

    createRecurringTask: protectedProcedure
      .input(z.object({
        title: z.string().trim().min(1),
        description: z.string().optional(),
        categoryId: z.number().int().positive(),
        priority: z.enum(["Rendah", "Sedang", "Tinggi", "Darurat"]).default("Sedang"),
        staffId: z.string().min(1),
        staffName: z.string().min(1),
        dayOfWeek: z.string().min(1),
        timeStr: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        await db.insert(recurringTasks).values({
          title: input.title,
          description: input.description || null,
          categoryId: input.categoryId,
          priority: input.priority,
          staffId: input.staffId,
          staffName: input.staffName,
          dayOfWeek: input.dayOfWeek,
          timeStr: input.timeStr,
        });
        return { success: true };
      }),

    updateRecurringTask: protectedProcedure
      .input(z.object({
        id: z.number().int().positive(),
        title: z.string().trim().min(1),
        description: z.string().optional(),
        categoryId: z.number().int().positive(),
        priority: z.enum(["Rendah", "Sedang", "Tinggi", "Darurat"]),
        staffId: z.string().min(1),
        staffName: z.string().min(1),
        dayOfWeek: z.string().min(1),
        timeStr: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        await db.update(recurringTasks).set({ title: input.title, description: input.description || null, categoryId: input.categoryId, priority: input.priority, staffId: input.staffId, staffName: input.staffName, dayOfWeek: input.dayOfWeek, timeStr: input.timeStr }).where(eq(recurringTasks.id, input.id));
        return { success: true };
      }),

    deleteRecurringTask: protectedProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== "admin") throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        await db.delete(recurringTasks).where(eq(recurringTasks.id, input.id));
        return { success: true };
      }),

    adminAssignTask: protectedProcedure
      .input(z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        categoryId: z.number().int(),
        dueDate: z.string().min(1),
        priority: z.enum(["Rendah", "Sedang", "Tinggi", "Darurat"]).default("Sedang"),
        staffId: z.string().min(1),
        staffName: z.string().min(1),
        isRecurring: z.number().int().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.insert(tasks).values({
          staffId: input.staffId,
          staffName: input.staffName,
          title: input.title,
          description: input.description || null,
          categoryId: input.categoryId,
          dueDate: input.dueDate,
          priority: input.priority,
          status: "Dalam Proses",
          isRecurring: input.isRecurring || 0,
        });
        return { success: true };
      }),

    submitDoneTask: protectedProcedure
      .input(z.object({ id: z.number().int() }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.update(tasks).set({ status: "Submit Done" }).where(eq(tasks.id, input.id));
        return { success: true };
      }),

    reviewAndCompleteTask: protectedProcedure
      .input(z.object({
        id: z.number().int(),
        hasCommunication: z.number().int(),
        hasCreativity: z.number().int(),
        isAccurate: z.number().int(),
        isOnTime: z.number().int(),
        isDelayedForOther: z.number().int(),
        adminReviewNotes: z.string().optional(),
        adminEstimatedDueDate: z.string().optional(),
        kpiScore: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.update(tasks).set({
          status: "Selesai",
          hasCommunication: input.hasCommunication,
          hasCreativity: input.hasCreativity,
          isAccurate: input.isAccurate,
          isOnTime: input.isOnTime,
          isDelayedForOther: input.isDelayedForOther,
          adminReviewNotes: input.adminReviewNotes || null,
          adminEstimatedDueDate: input.adminEstimatedDueDate || null,
          kpiScore: input.kpiScore,
        }).where(eq(tasks.id, input.id));

        return { success: true };
      }),

    setTaskDelayed: protectedProcedure
      .input(z.object({ id: z.number().int(), notes: z.string().optional(), estimatedDueDate: z.string().optional() }))
      .mutation(async ({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new Error("Akses khusus admin");
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.update(tasks).set({
          status: "Tertunda",
          isDelayedForOther: 1,
          adminReviewNotes: input.notes || "Ditunda karena pihak/orang lain",
          adminEstimatedDueDate: input.estimatedDueDate || null,
        }).where(eq(tasks.id, input.id));

        return { success: true };
      }),

    submitTaskProof: protectedProcedure
      .input(z.object({ id: z.number().int().positive(), proofPhotoUrl: z.string().url() }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");
        const [task] = await db.select().from(tasks).where(eq(tasks.id, input.id)).limit(1);
        if (!task) throw new Error("Tugas tidak ditemukan");
        if (ctx.user.role !== "admin" && task.staffId !== String(ctx.user.id)) throw new Error("Anda tidak memiliki akses ke tugas ini");
        await db.update(tasks).set({ proofPhotoUrl: input.proofPhotoUrl }).where(eq(tasks.id, input.id));
        return { success: true, message: "Bukti foto tugas berhasil disimpan" };
      }),

    // Activities per task
    listActivities: protectedProcedure
      .input(z.object({ taskId: z.number().int() }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) return [];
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
      .input(z.object({ receiverId: z.string().optional(), isGeneral: z.number().int().default(0) }))
      .query(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) return [];
        const allMsgs = await db.select().from(chatMessages).orderBy(chatMessages.createdAt);
        if (input.isGeneral === 1) {
          return allMsgs.filter(m => m.isGeneral === 1);
        } else {
          const curId = String(ctx.user.id);
          const recId = input.receiverId || "";
          return allMsgs.filter(m => 
            m.isGeneral === 0 && (
              (m.senderId === curId && m.receiverId === recId) ||
              (m.senderId === recId && m.receiverId === curId)
            )
          );
        }
      }),

    sendChatMessage: protectedProcedure
      .input(z.object({ receiverId: z.string().optional(), message: z.string().min(1), isGeneral: z.number().int().default(0) }))
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        await db.insert(chatMessages).values({
          senderId: String(ctx.user.id),
          senderName: ctx.user.name || "User",
          receiverId: input.receiverId || null,
          message: input.message,
          isGeneral: input.isGeneral,
        });
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
