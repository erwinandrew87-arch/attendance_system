import fs from "node:fs";
import XLSX from "xlsx";

const inputPath = process.argv[2];
if (!inputPath) throw new Error("Usage: node inspect-attendance-workbook.mjs <path>");
const workbook = XLSX.read(fs.readFileSync(inputPath), { type: "buffer", cellDates: false, raw: false });
console.log(JSON.stringify({
  sheetNames: workbook.SheetNames,
  sheets: workbook.SheetNames.slice(0, 3).map((name) => ({
    name,
    rows: XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: "" }).slice(0, 8),
  })),
}, null, 2));
