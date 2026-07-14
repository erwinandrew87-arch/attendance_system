import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { storagePut } from "./storage";
import { spawn } from "child_process";
import { writeFileSync, unlinkSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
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
      }))
      .mutation(async ({ input }) => {
        return new Promise((resolve, reject) => {
          const tempDir = tmpdir();
          const inputFile = join(tempDir, `attendance_${Date.now()}.csv`);
          const outputFile = join(tempDir, `report_${Date.now()}.xlsx`);
          
          try {
            // Write CSV to temp file
            writeFileSync(inputFile, input.csvContent);
            
            // Spawn Python process to process attendance
            const pythonProcess = spawn('python3', [
              join(__dirname, 'attendance_processor_cli.py'),
              inputFile,
              outputFile,
            ]);
            
            let stdoutOutput = '';
            let stderrOutput = '';
            
            pythonProcess.stdout.on('data', (data) => {
              stdoutOutput += data.toString();
            });
            
            pythonProcess.stderr.on('data', (data) => {
              stderrOutput += data.toString();
            });
            
            pythonProcess.on('close', async (code) => {
              try {
                if (code !== 0) {
                  // Try to parse error JSON from stderr
                  try {
                    const errorData = JSON.parse(stderrOutput);
                    throw new Error(errorData.error || 'Gagal memproses file CSV');
                  } catch (parseErr) {
                    throw new Error(`Gagal memproses file: ${stderrOutput || 'Unknown error'}`);
                  }
                }
                
                // Parse stdout JSON
                let result: any;
                try {
                  result = JSON.parse(stdoutOutput);
                } catch (parseErr) {
                  throw new Error('Invalid response from processor');
                }
                
                if (!result.success) {
                  throw new Error(result.error || 'Processing failed');
                }
                
                // Read the generated Excel file
                const fs = await import('fs/promises');
                const excelBuffer = await fs.readFile(outputFile);
                
                // Upload to storage
                const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
                const { url } = await storagePut(
                  `attendance_reports/report_${timestamp}.xlsx`,
                  excelBuffer,
                  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                );
                
                // Clean up temp files
                unlinkSync(inputFile);
                unlinkSync(outputFile);
                
                resolve({
                  success: true,
                  downloadUrl: url,
                  message: 'Laporan berhasil diproses',
                  summary: result.summary,
                });
              } catch (err) {
                // Clean up on error
                try {
                  unlinkSync(inputFile);
                } catch (e) {
                  // Ignore cleanup errors
                }
                try {
                  unlinkSync(outputFile);
                } catch (e) {
                  // Ignore cleanup errors
                }
                reject(err);
              }
            });
          } catch (err) {
            reject(err);
          }
        });
      }),
  }),
});

export type AppRouter = typeof appRouter;
