import ExcelJS from "exceljs";
import { getDb } from "./server/db.ts";
import { storageGetSignedUrl } from "./server/storage.ts";
import { attendanceReports } from "./drizzle/schema.ts";
import { desc } from "drizzle-orm";

const db = await getDb();
if (!db) throw new Error("Database unavailable");
const [report] = await db.select().from(attendanceReports).orderBy(desc(attendanceReports.createdAt)).limit(1);
if (!report) throw new Error("No attendance report found");
const signedUrl = await storageGetSignedUrl(report.storageKey);
const response = await fetch(signedUrl);
const buffer = Buffer.from(await response.arrayBuffer());
const workbook = new ExcelJS.Workbook();
await workbook.xlsx.load(buffer);
const sheets = workbook.worksheets.map((sheet) => {
  const rows = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber <= 7) rows.push(row.values);
  });
  return { name: sheet.name, rows };
});
console.log(JSON.stringify({ report: { id: report.id, filename: report.filename, storageKey: report.storageKey, createdAt: report.createdAt }, status: response.status, bytes: buffer.length, sheets: sheets.slice(0, 10) }, null, 2));
