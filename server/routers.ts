import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { storagePut } from "./storage";
import { AttendanceProcessor } from "./attendance_processor.ts";
import { getDb } from "./db";
import { attendanceFiles, attendanceReports } from "../drizzle/schema";
import { eq, desc } from "drizzle-orm";
import { readFileSync, writeFileSync, unlinkSync } from "fs";
import { join, dirname } from "path";
import { tmpdir } from "os";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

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
  }),
});

export type AppRouter = typeof appRouter;
